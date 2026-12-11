# Build-time configuration (not committed)

## google-oauth.json — Barry's Google sign-in

Google sign-in needs a registered OAuth client. Barry registers one once, and every copy of the
app built with it shows a plain "Sign in with Google".

1. Google Cloud Console → create a project (for example "Barry").
2. APIs & Services → Library → enable Gmail API, Google Drive API, Google Calendar API,
   Google Docs API, Google Sheets API and Google Slides API.
3. Google Auth Platform (OAuth consent screen) → app name "Barry", support email, logo.
   Audience: **External** so customers' accounts can sign in. While unverified, add testers
   under Test users (up to 100).
4. Data access → add the scopes Barry asks for (see `googleScopes` in Sources/Builtin.swift).
5. Clients → Create client → **Desktop app** → Download JSON.
6. Save the downloaded file here as `Config/google-oauth.json` and run `./build.sh`.

The file is git-ignored. Google treats a Desktop client's secret as not confidential, so shipping it
inside the app is the documented pattern for installed apps.

Before release to customers outside test users, Gmail and full Drive access are "restricted"
scopes: Google requires app verification and a yearly security assessment (CASA).

## microsoft-oauth.json — Barry's Microsoft 365 sign-in

Used by Barry's Outlook, Microsoft Teams and SharePoint connectors, which call Microsoft Graph.
(Anthropic's Microsoft 365 MCP server can't be used: its sign-in app only accepts Claude's own
return addresses.)

1. Microsoft Entra admin center (entra.microsoft.com) → App registrations → New registration.
   Name "Barry". Supported account types: **Accounts in any organizational directory (multitenant)**.
2. Redirect URI: platform **Public client/native (mobile & desktop)**, value `http://localhost`
   (Microsoft accepts any port on localhost for this platform).
3. API permissions → Microsoft Graph → Delegated: `offline_access`, `User.Read`, `Mail.ReadWrite`,
   `Calendars.Read`, `Chat.Read`, `ChatMessage.Send`, `Team.ReadBasic.All`, `Channel.ReadBasic.All`,
   `ChannelMessage.Read.All`, `Sites.Read.All`, `Files.Read.All`.
4. Branding & properties: publisher domain and logo. Consider publisher verification so customers
   see a verified app.
5. Copy the Application (client) ID into `Config/microsoft-oauth.json`:

   ```json
   { "client_id": "00000000-0000-0000-0000-000000000000" }
   ```

   Optional `"tenant"` to restrict sign-in to one organisation (default: any work account).
6. Run `./build.sh`.

Some permissions (`ChannelMessage.Read.All`, `Sites.Read.All`, `Files.Read.All`) need a customer's
admin to consent once for their organisation; Microsoft shows them that prompt at first sign-in.

## ConnectWise PSA (optional)

ConnectWise requires every integration to send a `clientId` header. Barry's is issued at
https://developer.connectwise.com (sign in → Client IDs → create one for "Barry"). Save it as
`Config/connectwise.json`:

```json
{ "clientId": "00000000-0000-0000-0000-000000000000" }
```

Without it, each company pastes its own Client ID in Settings → ConnectWise. The API keys always
come from the company (System → Members → API Members → API Keys) and stay in the Keychain.
