<?php

/**
 * Adds accounts to sign in with to the LOCAL Duma database, on top of the demo
 * restaurants the API's own DemoCatalogueSeeder creates. It only adds rows,
 * through the API's own actions, and changes no API file. Safe to run again:
 * an account that exists is left as it is.
 *
 * Choose an inbox you own and a password. Each account gets a plus-address of
 * that inbox, such as you+owner@example.com. Neither belongs in this file.
 *
 *   DEMO_EMAIL=you@example.com DEMO_PASSWORD=... php scripts/demo-accounts.php ../Duma_api
 */

declare(strict_types=1);

use App\Actions\Organisation\AssignTopRole;
use App\Actions\Organisation\CreateInstitution;
use App\Actions\Organisation\RecordOrganisationEvent;
use App\Actions\Organisation\SyncOrganisationRoles;
use App\Actions\Restaurant\CreateRestaurantApplication;
use App\Actions\Restaurant\SubmitRestaurantApplication;
use App\Authorization\InstitutionRole;
use App\Authorization\RestaurantRole;
use App\Models\BusinessStructure;
use App\Models\Institution;
use App\Models\InstitutionMember;
use App\Models\OrganisationEvent;
use App\Models\Restaurant;
use App\Models\RestaurantApplication;
use App\Models\RestaurantMember;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

final class DemoAccounts
{
    /** The bundled brands that the demo owner runs. */
    public const BRANDS = ['kfc', 'kips', 'steers', 'starbucks', 'amaryllis-hotel'];

    /** @var array<string, string> */
    private const STAFF = [
        'manager' => RestaurantRole::MANAGER,
        'cashier' => RestaurantRole::CASHIER,
        'kitchen' => RestaurantRole::KITCHEN,
        'dispatcher' => RestaurantRole::DISPATCHER,
    ];

    public function __construct(private readonly string $inbox, private readonly string $password) {}

    /** Plus-addresses of one inbox; locally, mail only goes to the dev outbox. */
    private function email(string $who): string
    {
        [$name, $domain] = explode('@', $this->inbox, 2);

        return "{$name}+{$who}@{$domain}";
    }

    public function run(): void
    {
        DB::transaction(function (): void {
            $admin = $this->account('admin', 'Duma Admin', 'admin');
            $this->account('customer', 'Thandi Moyo', 'customer');
            $this->account('caterer', 'Grace Mbewe', 'caterer');
            $this->restaurantTeam($admin);
            $this->institution($admin);
            $this->application();
        });
    }

    private function account(string $who, string $name, string $role): User
    {
        $user = User::query()->firstWhere('email', $this->email($who));

        if ($user === null) {
            $user = new User(['name' => $name, 'email' => $this->email($who), 'password' => $this->password]);
            $user->forceFill(['email_verified_at' => now()])->save();
            $user->assignRole($role);
            $user->refresh();
        }

        return $user;
    }

    private function restaurantTeam(User $admin): void
    {
        $owner = $this->account('owner', 'Chisomo Banda', 'customer');

        foreach (Restaurant::query()->whereIn('slug', self::BRANDS)->get() as $restaurant) {
            if ($this->isNotMember($restaurant, $owner)) {
                app(AssignTopRole::class)($admin, $restaurant, $owner);
            }
        }

        $kfc = Restaurant::query()->where('slug', 'kfc')->firstOrFail();
        $names = ['manager' => 'James Phiri', 'cashier' => 'Linda Zulu', 'kitchen' => 'Peter Kamanga', 'dispatcher' => 'Mwayi Gondwe'];

        foreach (self::STAFF as $who => $role) {
            $this->join($kfc, $this->account($who, $names[$who], 'customer'), new RestaurantMember, $role, $admin);
        }
    }

    private function institution(User $admin): void
    {
        $manager = $this->account('work', 'Tadala Nkhoma', 'customer');
        $institution = Institution::query()->firstWhere('name', 'Acme Malawi')
            ?? app(CreateInstitution::class)($admin, ['name' => 'Acme Malawi', 'type' => 'company'], $manager);

        $this->join($institution, $this->account('member', 'Yamikani Chirwa', 'customer'), new InstitutionMember, InstitutionRole::MEMBER, $admin);
    }

    /** One submitted application, so the admin has something to review. */
    private function application(): void
    {
        $applicant = $this->account('applicant', 'Memory Jere', 'customer');

        if (RestaurantApplication::query()->where('applicant_user_id', $applicant->getKey())->exists()) {
            return;
        }

        // Applications may be switched off (SWIVT_RESTAURANT_APPLICATIONS_OPEN); this one is sample data.
        $open = config('swivt.restaurant_applications.open');
        config(['swivt.restaurant_applications.open' => true]);

        $application = app(CreateRestaurantApplication::class)($applicant, [
            'business_name' => 'Mzuzu Harvest Kitchen',
            'business_structure_id' => BusinessStructure::query()->where('is_active', true)->orderBy('position')->value('id'),
            'contact_email' => $this->email('applicant'),
            'description' => 'Northern Malawi dishes, cooked to order.',
            'address' => 'Area 47, Sector 3', 'city' => 'Lilongwe',
            'branch_name' => 'Area 47', 'branch_address' => 'Area 47, Sector 3',
            'branch_latitude' => -13.9401, 'branch_longitude' => 33.7702,
        ]);
        app(SubmitRestaurantApplication::class)($applicant, $application);

        config(['swivt.restaurant_applications.open' => $open]);
    }

    private function join(Restaurant|Institution $organisation, User $user, RestaurantMember|InstitutionMember $membership, string $role, User $admin): void
    {
        if (! $this->isNotMember($organisation, $user)) {
            return;
        }

        $membership->forceFill([
            $organisation instanceof Restaurant ? 'restaurant_id' : 'institution_id' => $organisation->getKey(),
            'user_id' => $user->getKey(),
            'role' => $role,
            'status' => RestaurantMember::STATUS_ACTIVE,
            'joined_at' => now(),
        ]);

        if ($organisation instanceof Institution) {
            $membership->forceFill(['exclusive' => $organisation->exclusive_membership]);
        }

        $membership->save();
        app(SyncOrganisationRoles::class)($user);
        app(RecordOrganisationEvent::class)($organisation, OrganisationEvent::TYPE_MEMBER_ADDED, $user, ['role' => $role], $admin);
    }

    /** Someone removed or suspended since is not put back. */
    private function isNotMember(Model $organisation, User $user): bool
    {
        return $organisation->members()->where('user_id', $user->getKey())->doesntExist();
    }
}

$api = rtrim($argv[1] ?? dirname(__DIR__, 2).'/Duma_api', '/\\');
require $api.'/vendor/autoload.php';
$app = require $api.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

// These accounts share a published password, so they must never reach a hosted database.
$database = config('database.connections.'.config('database.default'));
if (! $app->environment('local') || ! in_array($database['host'] ?? '', ['127.0.0.1', 'localhost'], true)) {
    fwrite(STDERR, "Stopped: this is not a local Duma database.\n");
    exit(1);
}
if (Restaurant::query()->whereIn('slug', DemoAccounts::BRANDS)->count() !== count(DemoAccounts::BRANDS)) {
    fwrite(STDERR, "Stopped: the demo restaurants are missing. Seed the API's DemoCatalogueSeeder first.\n");
    exit(1);
}


$inbox = (string) getenv('DEMO_EMAIL');
$password = (string) getenv('DEMO_PASSWORD');
if (! filter_var($inbox, FILTER_VALIDATE_EMAIL) || $password === '') {
    fwrite(STDERR, "Stopped: set DEMO_EMAIL and DEMO_PASSWORD first.\n");
    exit(1);
}

(new DemoAccounts($inbox, $password))->run();
echo "Demo accounts are ready.\n";
