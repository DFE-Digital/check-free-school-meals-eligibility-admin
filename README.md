# Check Your Eligibility Admin

This repository contains the Free School Meals (FSM) Admin portal.

## Prerequisites

- .NET 10 SDK to build and run the projects locally.
- .NET 10 runtime on the target Azure App Service.
- Node.js 20 or later for the school-search tests and Cypress.

### Local development setup

Configure the admin application's API and DfE Sign-in settings for your local environment. Use environment variables or local configuration for secrets; do not commit them. The application can also load secrets from Azure Key Vault when `FSM_ADMIN_KEY_VAULT_NAME` is configured.

Run the application with:

```powershell
dotnet run --project .\CheckYourEligibility.Admin\CheckYourEligibility.Admin.csproj --launch-profile https
```

The HTTPS profile uses `https://localhost:7228`. For the related Parent Portal, see the [FSM Parent local setup guide](https://dfedigital.atlassian.net/wiki/spaces/ECE/pages/6144294917); its configuration is specific to the parent application.

## How to run tests

### Unit tests

```powershell
dotnet test .\CheckYourEligibility.Admin.Tests\CheckYourEligibility.Admin.Tests.csproj
node --test .\tests\schoolSearch.test.cjs
```

### Cypress testing

Cypress integration and end-to-end tests require a running application. See the [Cypress setup guide](tests/README.md) for configuration and testing standards.

### Playwright testing

The local-only Playwright proof of concept requires the admin application, the Eligibility Checking Engine API and test credentials. See the [Playwright setup guide](CheckYourEligibility.Admin.Playwright.Tests/README.md).

## Ways of working

### Releasing code

Submit pull requests to `main` with functioning code. Reviewers check that the automated tests pass and review the changes. Once approved, the author merges the pull request and deletes the branch.

### Secrets

Do not commit active secrets to this repository. If a secret is committed, notify the appropriate DfE contacts and follow DfE incident and remediation processes.
