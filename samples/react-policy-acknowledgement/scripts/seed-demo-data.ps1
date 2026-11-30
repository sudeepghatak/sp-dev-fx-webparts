<#
.SYNOPSIS
  Fills the "Policy Acknowledgements" list with dummy data so the dashboard has something to show.

.DESCRIPTION
  Run provision-lists.ps1 -AddSamplePolicies first so the Policies library has documents.
  For every policy that requires acknowledgement, this script adds acknowledgements for a
  spread of the site's users:
    - most users acknowledge the current version, on a date in the last few weeks
    - some acknowledge an older version only (shows as needing re-acknowledgement)
    - some have not acknowledged at all (shows as pending or overdue)
  The mix is repeatable (fixed random seed) and the script is safe to run more than once:
  an acknowledgement that already exists for the same policy, version and user is skipped.

.PARAMETER SiteUrl
  The site that holds the two lists, e.g. https://contoso.sharepoint.com/sites/compliance

.PARAMETER ClientId
  Client ID of an Entra ID app registration that PnP PowerShell can sign in with.

.PARAMETER Emails
  Optional list of people to seed for. When left out, every user found on the site is used.

.PARAMETER Clear
  Deletes every item in the acknowledgements list before seeding. Asks for confirmation.

.EXAMPLE
  ./seed-demo-data.ps1 -SiteUrl https://contoso.sharepoint.com/sites/compliance -ClientId <app-id>

.EXAMPLE
  ./seed-demo-data.ps1 -SiteUrl <url> -ClientId <app-id> -Emails a@contoso.com,b@contoso.com -Clear

.NOTES
  Requires the PnP.PowerShell module and Owner rights on the site.
  The people must be real site users, because the web part builds its list of people from the site.
#>
[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'High')]
param(
  [Parameter(Mandatory = $true)] [string] $SiteUrl,
  [Parameter(Mandatory = $true)] [string] $ClientId,
  [string] $PoliciesLibraryTitle = 'Policies',
  [string] $AcknowledgementsListTitle = 'Policy Acknowledgements',
  [string[]] $Emails,
  [switch] $Clear
)

$ErrorActionPreference = 'Stop'

Connect-PnPOnline -Url $SiteUrl -ClientId $ClientId -Interactive

# People
if ($Emails) {
  $people = foreach ($e in $Emails) {
    $u = Get-PnPUser | Where-Object { $_.Email -eq $e } | Select-Object -First 1
    if ($u) { [pscustomobject]@{ Name = $u.Title; Email = $u.Email } }
    else { Write-Warning "No site user with email $e, skipping." }
  }
} else {
  $people = Get-PnPUser |
    Where-Object { $_.PrincipalType -eq 'User' -and $_.Email -and $_.LoginName -like '*|membership|*' } |
    ForEach-Object { [pscustomobject]@{ Name = $_.Title; Email = $_.Email } }
}
$people = @($people)
if ($people.Count -eq 0) {
  throw 'No users found on the site. Add some people to the site, or pass -Emails.'
}
Write-Host "Seeding for $($people.Count) people."

# Policies that need acknowledgement
$policies = @(Get-PnPListItem -List $PoliciesLibraryTitle -PageSize 500 |
  Where-Object { $_['RequiresAck'] -eq $true })
if ($policies.Count -eq 0) {
  throw "No policies with 'Requires acknowledgement' found in '$PoliciesLibraryTitle'. Run provision-lists.ps1 -AddSamplePolicies first."
}
Write-Host "Found $($policies.Count) policies."

# Optional wipe
if ($Clear -and $PSCmdlet.ShouldProcess($AcknowledgementsListTitle, 'Delete all items')) {
  Get-PnPListItem -List $AcknowledgementsListTitle -PageSize 500 |
    ForEach-Object { Remove-PnPListItem -List $AcknowledgementsListTitle -Identity $_.Id -Force }
  Write-Host "Cleared '$AcknowledgementsListTitle'."
}

# Existing acknowledgements, so reruns do not create duplicates
$existing = @{}
Get-PnPListItem -List $AcknowledgementsListTitle -PageSize 500 | ForEach-Object {
  $existing["$($_['PolicyId'])|$($_['PolicyVersion'])|$($_['UserEmail'])".ToLower()] = $true
}

function Add-Ack {
  param($Policy, [string] $Version, $Person, [datetime] $When)
  $key = "$($Policy.Id)|$Version|$($Person.Email)".ToLower()
  if ($existing.ContainsKey($key)) { return $false }
  $title = if ($Policy['Title']) { $Policy['Title'] } else { $Policy['FileLeafRef'] }
  Add-PnPListItem -List $AcknowledgementsListTitle -Values @{
    Title         = $title
    PolicyId      = $Policy.Id
    PolicyVersion = $Version
    UserEmail     = $Person.Email
    UserName      = $Person.Name
    Created       = $When
  } | Out-Null
  $existing[$key] = $true
  return $true
}

# Fixed seed: the same people get the same outcome on every run.
$rng = [System.Random]::new(42)
$added = 0

foreach ($policy in $policies) {
  $version = if ($policy['PolicyVersion']) { [string]$policy['PolicyVersion'] } else { '1.0' }
  foreach ($person in $people) {
    $roll = $rng.NextDouble()
    if ($roll -lt 0.60) {
      # Acknowledged the current version, 1 to 28 days ago.
      $when = (Get-Date).AddDays(-$rng.Next(1, 29)).AddMinutes(-$rng.Next(0, 600))
      if (Add-Ack -Policy $policy -Version $version -Person $person -When $when) { $added++ }
    } elseif ($roll -lt 0.75) {
      # Acknowledged only an older version, so the current one is still outstanding.
      $when = (Get-Date).AddDays(-$rng.Next(60, 200))
      if (Add-Ack -Policy $policy -Version '0.9' -Person $person -When $when) { $added++ }
    }
    # Otherwise: has not acknowledged anything for this policy.
  }
  Write-Host "  $($policy['FileLeafRef']) (v$version) done."
}

Write-Host "Done. Added $added acknowledgements. Refresh the page with demo data turned off."
