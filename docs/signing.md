# Signing and notarising the Mac app

Release builds are ad-hoc signed until the five secrets below exist. Testers then have to click **Open Anyway** once per version, and macOS forgets the Accessibility switch after each update. With a Developer ID, the release workflow signs and notarises automatically, the warning goes away, and the Accessibility switch survives updates.

Steps 1 to 4 need the Apple Developer account holder to sign in.

1. **Wait for the membership to be active.** Apple sends an email when enrolment is done.
2. **Create a Developer ID Application certificate.** Easiest in Xcode: _Settings → Accounts →_ select the team _→ Manage Certificates… → + → Developer ID Application_. (Or at developer.apple.com → Certificates, using a signing request from Keychain Access.)
3. **Export it as a .p12.** In Keychain Access, under _My Certificates_, right-click _Developer ID Application: …_ → _Export…_, save as `typeimals.p12` and choose a password.
4. **Make an app-specific password** at [account.apple.com](https://account.apple.com) → _Sign-In and Security → App-Specific Passwords_, named for example "Typeimals notarisation".
5. **Find the Team ID** on developer.apple.com → _Account → Membership details_ (10 characters).
6. **Add the GitHub secrets.** Each command asks for the value, so nothing ends up in your shell history:

   ```bash
   base64 -i typeimals.p12 | gh secret set MAC_CERTIFICATE_P12_BASE64 -R schylermanning/typeimals
   gh secret set MAC_CERTIFICATE_PASSWORD -R schylermanning/typeimals
   gh secret set APPLE_ID -R schylermanning/typeimals
   gh secret set APPLE_APP_SPECIFIC_PASSWORD -R schylermanning/typeimals
   gh secret set APPLE_TEAM_ID -R schylermanning/typeimals
   ```

   Then delete `typeimals.p12` from disk.

7. **Test it** with _Actions → Release → Run workflow_. The Mac job log should show the app being signed with "Developer ID Application" and notarised. Download the `typeimals-mac` artifact and check it:

   ```bash
   spctl -a -vv -t exec /Applications/Typeimals.app   # expect: accepted, source=Notarized Developer ID
   ```
