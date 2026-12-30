# Supabase setup

`schema.sql` creates the PostgreSQL tables, RLS policies, owner-aware deletion and staff-management RPCs, the stock ledger, and only the event/Pit Stop structure needed by the app. It does not insert operational records. Do not run the MySQL `database.sql` file in Supabase.

## Database

Run all of the latest `schema.sql` in **Supabase → SQL Editor** before using the latest web app. This adds ownership fields, updates RLS policies and staff RPCs, and creates the stock-history ledger, yearly income records, public site settings, and donation submissions. It is designed to be rerun: policies and required event/Pit Stop structure use conflict handling. Existing operational rows are preserved; rows without a creator remain Admin-deletable only. A fresh setup has no operational records and starts stock counts at zero. Refresh Table Editor to verify `events`, `pit_stops`, `profiles`, `initial_admin_claims`, `daily_sales`, `garap_sessions`, `finance_transactions`, `news`, `stock_bags`, `stock_bag_entries`, `distributions`, `annual_income`, `site_settings`, and `donation_submissions`.

Financial, stock, and distribution tables are readable only by active Admin/Panitia profiles. Public access to profile creation is intentionally not allowed.

Visitors may submit a donation registration, but only active Admin/Panitia accounts can read registrations. A Panitia account may delete its own authenticated registration; Admin can delete any registration. Public site settings contain website content such as event details, Pit Stop descriptions, logistics donors, contacts, posko details, donation transfer information, and report signatory names. Admins edit these through the website. Do not store private credentials or service-role keys in site settings.

Admins assign a unique username during the first-admin setup and when inviting staff. Email remains the Supabase login/invitation address, but the staff list and stock history display usernames instead. Use **Pengaturan → Undang akun** to assign usernames to existing accounts. Operational entries record their creator: Panitia can delete their own entries, while Admin can delete any. Existing records without a `created_by` value cannot be reliably attributed and remain Admin-deletable only. Sales and garap records for an existing date cannot be overwritten by a different Panitia account.

## Web connection and email invitations

The browser uses the publishable key from `config.js`; that key is designed to be public. RLS remains the access control. Never put a database password or `service_role` key in browser code or GitHub.

The web app uses `js/supabase-api.js` when Supabase configuration is present. Login uses Supabase email/password auth. Admin invitations and first-admin setup use the `staff-access` Edge Function. Users are not allowed to self-register; invited accounts remain inactive until the recipient opens the invitation, verifies their email, and creates a password.

Before sending invitations, configure Supabase **Authentication → URL Configuration**:

- Set the Site URL to the deployed website URL.
- Add the local test URL (for example `http://127.0.0.1:8011/**`) and deployed site URL to Redirect URLs.
- Configure a trusted SMTP sender in **Authentication → SMTP Settings**. Supabase's default mail service is intended for limited testing and may not deliver to arbitrary recipients.

1. Install the Supabase CLI. On Windows, Supabase's documented option is [Scoop](https://scoop.sh/); after installing Scoop, run these PowerShell commands:

   ```powershell
   scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
   scoop install supabase
   supabase --version
   ```

   Then, from the repository root, connect the CLI to the hosted project:

   ```powershell
   supabase login
   supabase link --project-ref judpldqzeskvvjmtdwgr
   ```

   Alternatively, with Node.js 20 or newer, install the CLI in this project using `npm install supabase --save-dev`, then prefix the commands below with `npx` (for example, `npx supabase login`). See the [official CLI installation guide](https://supabase.com/docs/guides/local-development/cli/getting-started) for other options. You do not need to run `supabase start` or install Docker to deploy this function to the hosted project.

2. Set a strong, one-time setup secret locally. Do not send it to anyone:

   ```powershell
   supabase secrets set BALAP_SETUP_SECRET="choose-a-long-random-secret"
   ```

   Supabase provides the project credentials to Edge Functions. If the service-role secret is not present in the Edge Function environment, configure it through the Supabase dashboard's function secrets—never in this repository.

3. Deploy the function with gateway JWT verification disabled; the function independently checks Admin sessions for invitations, and first-admin setup uses the one-time setup secret:

   ```powershell
   supabase functions deploy staff-access --no-verify-jwt
   ```

4. Serve the static site over HTTP; Laragon/PHP is not required for the Supabase version. From the repository root, run:

   ```powershell
   python -m http.server 8011 --bind 127.0.0.1
   ```

   Open `http://127.0.0.1:8011/` and keep the terminal open while testing. Press `Ctrl+C` to stop the server. If Python is unavailable, VS Code's Live Server extension is another option. Do not open `index.html` directly as `file://`.
5. On first use, enter the first Admin's email, username, and setup secret on the login page. The Admin must open the email and create a password before access becomes active. After the first invitation is created, the setup secret cannot be used again.
6. After login, Admin can invite accounts under **Pengaturan → Undang akun**, assigning an email, username, and role. Existing accounts without usernames can be assigned one in the same section.

The service-role key is used only inside the Edge Function. Do not paste it into the web app or chat. The local preview mode remains separate and does not authenticate with Supabase.

Active Admins can delete any news, sales, garap sessions, financial transactions, distributions, donation registrations, and non-baseline stock additions. Panitia can delete only records created by their own account. Deleting a stock addition also decrements its aggregate filled-bag count. Admins can update other users' usernames and roles from **Pengaturan**; the final active Admin cannot be demoted.
