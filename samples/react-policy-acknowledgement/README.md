# Policy Acknowledgement

## Summary

A SharePoint Framework web part that lets staff confirm they have read policy documents, and shows managers and compliance owners who is still outstanding.

- **Staff** see a to-do list of the policies they must acknowledge, with due dates and overdue flags, and confirm each one with a single dialog.
- **Policy owners** see a dashboard of completion per policy, can list the people who have not acknowledged, email a reminder, and export the results to CSV.
- **Versions matter.** An acknowledgement only counts for the version of the policy it was made against. When the `PolicyVersion` of a document changes, everyone is asked again.

The web part ships with demo data turned on, so it renders a working example with no setup.

## Screenshots

**To-do list.** Staff see the policies they still need to confirm, with due dates and status.

![My policies, to do](./assets/my-policies-todo.png)

**Acknowledge dialog.** Each policy opens a dialog with a link to the document and an explicit confirmation.

![Acknowledge dialog](./assets/acknowledge-dialog.png)

**Completed.** Acknowledged policies show the date they were confirmed.

![My policies, completed](./assets/my-policies-completed.png)

## Compatibility

| | |
| --- | --- |
| SPFx | 1.23.2 |
| Node.js | `>=22.14.0 <23.0.0` |
| React | 17.0.1 |
| Fluent UI | `@fluentui/react` 8 |
| Toolchain | Heft |
| Hosts | SharePoint Online (web part and full page) |

Check [aka.ms/spfx-matrix](https://aka.ms/spfx-matrix) before publishing.

## Prerequisites

To use real data, create two lists on the site. The quickest way is the provisioning script, which creates both lists, their columns and the item-level permissions:

```powershell
./scripts/provision-lists.ps1 -SiteUrl https://contoso.sharepoint.com/sites/compliance -ClientId <app-id> -AddSamplePolicies
```

It needs the [PnP.PowerShell](https://pnp.github.io/powershell/) module and Owner rights on the site, and it is safe to run more than once. To create the lists by hand instead, use the columns below.

### Optional: add dummy acknowledgements

To see the compliance dashboard with realistic numbers, run the second script after the first. It adds acknowledgements for the users on the site:

```powershell
./scripts/seed-demo-data.ps1 -SiteUrl https://contoso.sharepoint.com/sites/compliance -ClientId <app-id>
```

- About 60% of people acknowledge the current version, on a date in the last four weeks.
- About 15% acknowledged only an older version, so they are asked again.
- The rest have not acknowledged, so they show as outstanding or overdue.
- Run `provision-lists.ps1 -AddSamplePolicies` first so the library has policies to acknowledge.
- Use `-Emails a@contoso.com,b@contoso.com` to seed only specific people, and `-Clear` to empty the acknowledgements list first (it asks for confirmation).
- The mix is repeatable, and reruns skip acknowledgements that already exist.

The people must be real users of the site, because the dashboard builds its list of people from the site. Remove the dummy rows before real use, with `-Clear` or by deleting them from the list.

Run both scripts with `pwsh -File <script> ...` if your shell cannot run `.ps1` files directly.

**Policies** (document library). Add these columns:

| Column | Internal name | Type | Notes |
| --- | --- | --- | --- |
| Version | `PolicyVersion` | Single line of text | Change it when the policy changes |
| Due date | `DueDate` | Date and time | Optional |
| Requires acknowledgement | `RequiresAck` | Yes/No | Only items set to Yes are shown |

**Policy Acknowledgements** (custom list). Keep the default `Title` column and add:

| Column | Internal name | Type |
| --- | --- | --- |
| Policy ID | `PolicyId` | Number |
| Version | `PolicyVersion` | Single line of text |
| User email | `UserEmail` | Single line of text |
| User name | `UserName` | Single line of text |

Create each column with the internal name shown (create it without spaces, then rename the display name if you wish).

### Permissions

The web part runs as the signed-in user, so list permissions decide what each person can do.

- Give all staff **Contribute** on the acknowledgements list, but turn on **Advanced settings > Item-level permissions > Read items that were created by the user** so staff can only see their own records. People with **Manage Lists** permission, such as site owners, always see every item, so the dashboard is only complete for them. Other users see only their own acknowledgements.
- The list of people on the dashboard comes from the site's user information list (`/_api/web/siteusers`). Use a site whose members are the people who must acknowledge.
- The web part does not verify identity beyond the signed-in user. It is a record-keeping convenience, not a legally binding e-signature.

## Minimal path to awesome

```bash
git clone https://github.com/pnp/sp-dev-fx-webparts.git
cd sp-dev-fx-webparts/samples/react-policy-acknowledgement
npm install
npm run build
```

Upload `sharepoint/solution/react-policy-acknowledgement.sppkg` to the tenant app catalog, add the app to a site, then add the **Policy Acknowledgement** web part to a page. To debug, run `npm run start`.

In the property pane, turn **Use demo data** off and enter the titles of your two lists.

## Features

- Employee to-do list with overdue and due-soon status
- Acknowledge dialog with a link to the document and an explicit confirmation
- Version-aware acknowledgements with a "please acknowledge again" prompt
- Compliance dashboard with per-policy completion and a list of outstanding people
- Email reminder (opens your mail client with the outstanding people in Bcc)
- CSV export of one row per person per policy, with spreadsheet formula characters escaped
- Demo data mode, SharePoint theme support

## Tests

`npm run build` runs the Jest suite, which covers version-aware matching, status and sorting, completion maths and CSV escaping.

## Contributors

- [Sudeep Ghatak](https://github.com/sudeepghatak)

## Version history

| Version | Date | Comments |
| --- | --- | --- |
| 1.0 | TBD | Initial release |

## Disclaimer

**THIS CODE IS PROVIDED _AS IS_ WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

<!-- Required by PnP validation. Must be an HTML img tag, not Markdown. -->
<img src="https://m365-visitor-stats.azurewebsites.net/sp-dev-fx-webparts/samples/react-policy-acknowledgement" />
