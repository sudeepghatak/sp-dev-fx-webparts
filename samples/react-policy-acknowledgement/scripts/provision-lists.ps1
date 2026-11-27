<#
.SYNOPSIS
  Creates the two lists used by the Policy Acknowledgement web part.

.DESCRIPTION
  - "Policies" document library with PolicyVersion, DueDate and RequiresAck columns.
  - "Policy Acknowledgements" list with PolicyId, PolicyVersion, UserEmail and UserName columns,
    where people can only see and edit the items they created.
  Safe to run more than once: anything that already exists is skipped.

.PARAMETER SiteUrl
  The site to create the lists on, e.g. https://contoso.sharepoint.com/sites/compliance

.PARAMETER ClientId
  Client ID of an Entra ID app registration that PnP PowerShell can sign in with.
  Required by PnP.PowerShell 2.x. See https://pnp.github.io/powershell/articles/registerapplication.html

.PARAMETER AddSamplePolicies
  Also uploads three small sample documents so there is something to acknowledge.

.EXAMPLE
  ./provision-lists.ps1 -SiteUrl https://contoso.sharepoint.com/sites/compliance -ClientId <app-id> -AddSamplePolicies

.NOTES
  Requires the PnP.PowerShell module (Install-Module PnP.PowerShell) and Owner rights on the site.
  If you rename a list, enter the same titles in the web part's property pane.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)] [string] $SiteUrl,
  [Parameter(Mandatory = $true)] [string] $ClientId,
  [string] $PoliciesLibraryTitle = 'Policies',
  [string] $AcknowledgementsListTitle = 'Policy Acknowledgements',
  [switch] $AddSamplePolicies
)

$ErrorActionPreference = 'Stop'

Connect-PnPOnline -Url $SiteUrl -ClientId $ClientId -Interactive

function Ensure-List {
  param([string] $Title, [string] $Template)
  if (Get-PnPList -Identity $Title -ErrorAction SilentlyContinue) {
    Write-Host "List '$Title' already exists, skipping creation."
  } else {
    New-PnPList -Title $Title -Template $Template -OnQuickLaunch | Out-Null
    Write-Host "Created '$Title'."
  }
}

function Ensure-Field {
  param([string] $List, [string] $InternalName, [string] $DisplayName, [string] $Type)
  if (Get-PnPField -List $List -Identity $InternalName -ErrorAction SilentlyContinue) {
    Write-Host "  Column $InternalName already exists, skipping."
  } else {
    # Created with the internal name first so it has no spaces, then shown under a friendly name.
    Add-PnPField -List $List -InternalName $InternalName -DisplayName $DisplayName -Type $Type -AddToDefaultView | Out-Null
    Write-Host "  Added column $InternalName."
  }
}

# Policies library
Ensure-List -Title $PoliciesLibraryTitle -Template DocumentLibrary
Ensure-Field -List $PoliciesLibraryTitle -InternalName 'PolicyVersion' -DisplayName 'Version' -Type Text
Ensure-Field -List $PoliciesLibraryTitle -InternalName 'DueDate' -DisplayName 'Due date' -Type DateTime
Ensure-Field -List $PoliciesLibraryTitle -InternalName 'RequiresAck' -DisplayName 'Requires acknowledgement' -Type Boolean

# Acknowledgements list
Ensure-List -Title $AcknowledgementsListTitle -Template GenericList
Ensure-Field -List $AcknowledgementsListTitle -InternalName 'PolicyId' -DisplayName 'Policy ID' -Type Number
Ensure-Field -List $AcknowledgementsListTitle -InternalName 'PolicyVersion' -DisplayName 'Version' -Type Text
Ensure-Field -List $AcknowledgementsListTitle -InternalName 'UserEmail' -DisplayName 'User email' -Type Text
Ensure-Field -List $AcknowledgementsListTitle -InternalName 'UserName' -DisplayName 'User name' -Type Text

# ReadSecurity 2 / WriteSecurity 2: people see and edit only the items they created.
# Site owners (Manage Lists) still see every item, which the dashboard needs.
Set-PnPList -Identity $AcknowledgementsListTitle -ReadSecurity 2 -WriteSecurity 2
Write-Host "Item-level permissions set on '$AcknowledgementsListTitle'."

if ($AddSamplePolicies) {
  $samples = @(
    @{ Name = 'Code-of-Conduct.txt';       Version = '2.3'; Days = 14 },
    @{ Name = 'Remote-Working-Guidelines.txt'; Version = '1.2'; Days = 30 },
    @{ Name = 'Acceptable-Use-of-AI-Tools.txt'; Version = '1.0'; Days = 7 }
  )
  foreach ($s in $samples) {
    $file = Add-PnPFile -Folder $PoliciesLibraryTitle -FileName $s.Name -Content "Sample policy: $($s.Name). Replace with your own document."
    Set-PnPListItem -List $PoliciesLibraryTitle -Identity $file.ListItemAllFields.Id -Values @{
      PolicyVersion = $s.Version
      DueDate       = (Get-Date).AddDays($s.Days)
      RequiresAck   = $true
    } | Out-Null
    Write-Host "Uploaded $($s.Name)."
  }
}

Write-Host 'Done. Add the Policy Acknowledgement web part to a page and turn off demo data.'
