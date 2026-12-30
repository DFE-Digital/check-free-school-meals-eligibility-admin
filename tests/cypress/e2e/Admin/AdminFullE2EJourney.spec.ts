import { getValidChildDob, getInvalidChildDob } from '../../support/dateHelpers';
describe('Full journey of creating an application through school portal through to approving in LA portal', () => {
    const parentFirstName = 'Tim';
    const parentLastName = Cypress.env('lastName');
    const parentEmailAddress = 'TimJones@Example.com';
    const NIN = 'PN668767B'
    const childFirstName = 'Timmy';
    const childLastName = 'Smith';
    const uniqueSuffix = Cypress._.times(
        6,
        () => Cypress._.sample('abcdefghijklmnopqrstuvwxyz')
    ).join('');

    const accentedChildFirstName = `Dénis${uniqueSuffix}`;
    const unaccentedChildFirstName = `Denis${uniqueSuffix}`;

    it('Will allow a school user to create an application that may not be eligible and send it for appeal', () => {

        cy.checkSession('school');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.wait(1);
        cy.get('.govuk-caption-l').should('include.text', 'The Telford Park School');

        //Add parent details
        cy.contains('Run a check for one parent or guardian').click();
        cy.get('#consent').check();
        cy.get('#submitButton').click();
        cy.url().should('include', '/Check/Enter_Details');
        cy.get('#FirstName').type(parentFirstName);
        cy.get('#LastName').type(parentLastName);
        cy.get('#EmailAddress').type(parentEmailAddress);
        cy.get('[id="DateOfBirth.Day"]').type('01');
        cy.get('[id="DateOfBirth.Month"]').type('01');
        cy.get('[id="DateOfBirth.Year"]').type('1990');
        cy.get('#identifierType-nino').check();
        cy.get('#NationalInsuranceNumber').type(NIN);
        cy.contains('button', 'Run check').click();

        //Not eligible outcome
        cy.get('p.govuk-notification-banner__heading', { timeout: 80000 }).should('include.text', 'The children of this parent or guardian are not eligible');
        cy.get('.govuk-notification-banner__title').should('include.text', 'Not eligible at time of check');
        cy.contains('button.govuk-button', 'Appeal now').click();

        //Enter child details
        cy.url().should('include', '/Enter_Child_Details');
        cy.get('[id="ChildList[0].FirstName"]').type(childFirstName);
        cy.get('[id="ChildList[0].LastName"]').type(childLastName);

        const childDob = getValidChildDob();

        cy.get('[id="ChildList[0].DateOfBirth.Day"]').type(childDob.day);
        cy.get('[id="ChildList[0].DateOfBirth.Month"]').type(childDob.month);
        cy.get('[id="ChildList[0].DateOfBirth.Year"]').type(childDob.year);

        cy.contains('button', 'Add another child').click();
        cy.contains('button', 'Remove').click();
        cy.contains('button', 'Save and continue').click();

        //Add supporting evidence or skip
        cy.get('h1').should('include.text', 'Send supporting evidence');
        cy.fixture('TestImage.png').then(fileContent => {
            cy.get('input[type="file"]').attachFile({
                fileContent,
                fileName: 'TestImage.png',
                mimeType: 'image/png'
            });
        });
        cy.contains('button', 'Attach evidence').click();

        //Check answers page
        cy.get('.govuk-heading-l').should('include.text', 'Check your answers before submitting');
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Name', `${parentFirstName} ${parentLastName}`);
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Date of birth', '1 January 1990');
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'National Insurance number', NIN);
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Email address', parentEmailAddress);
        cy.CheckValuesInSummaryCard('Child 1 details', "Name", childFirstName + " " + childLastName);
        cy.CheckValuesInSummaryCard('Evidence', "TestImage.png", "Uploaded");
        cy.contains('button', 'Save details').click();

        //Appeals Registered confirmation page
        cy.url().should('include', '/Check/AppealsRegistered');

        cy.url().should('include', '/Check/AppealsRegistered');

        cy.get('.govuk-table tbody tr')
            .first()
            .find('td')
            .eq(1)
            .invoke('text')
            .should('not.be.empty')
            .then(text => text.trim())
            .as('referenceNumber');

        cy.get('@referenceNumber').then((ref) => {
            cy.log(`Reference number is: ${ref}`);
        });

        cy.get('a.signOut').click();
        cy.wait(1000);

        //Allows a user when logged into the LA portal to approve the application review
        //Log in a LA and navigate to Pending Applications
        cy.checkSession('LA');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.get('.govuk-caption-l').should('include.text', 'Telford And Wrekin Council');
        cy.contains('.govuk-link', 'Pending applications').click();

        //Approve Not Eligible Appeal Application from earlier
        cy.url().should('contain', 'Application/PendingApplications');
        //Go to the last page of results
        cy.get('.govuk-pagination__list').find('a[href*="PageNumber"]').not('[rel="next"]').last().click();
        cy.get<string>('@referenceNumber').then((ref) => {
            cy.scanPagesForNewValue(ref, 10);
        });

        cy.contains('Approve for expanded free school meals').parent().find('input[type="radio"]').check();
        cy.contains('.govuk-button', 'Save and continue').click();
        // Submit confirmation
        cy.contains('.govuk-button', 'Approve now').click();

        //Search for approved application
        cy.visit('/home');
        cy.contains('Search all records').click();
        cy.url().should('contain', 'Application/SearchResults');

        cy.get<string>('@referenceNumber').then((ref) => {
            cy.get('#Keyword').type(ref);
        });

        cy.contains('button.govuk-button', 'Apply filters').click(); //Apply filters
        cy.url().should('include', 'Application/SearchResults');
        cy.get('h2').should('contain.text', 'Showing 1 results');
        cy.get<string>('@referenceNumber').then((ref) => {
            cy.get('.govuk-table')
                .find('tbody tr')
                .eq(0)
                .find('td')
                .eq(0)
                .should('contain.text', ref);
        });
        cy.get('.govuk-table')
            .find('tbody tr')
            .eq(0)
            .find('td')
            .eq(5)
            .should('contain.text', 'Reviewed entitled');

        cy.get('a.signOut').click();
        cy.wait(1000);

        //Allows a user when back logged into the School portal to finalise the application
        cy.checkSession('school');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.wait(1);
        cy.get('.govuk-caption-l').should('include.text', 'The Telford Park School');

        cy.contains('Finalise applications').click();
        cy.url().should('contain', 'Application/FinaliseApplications');
        cy.get<string>('@referenceNumber').then((ref) => {
            cy.findNewApplicationFinalise(ref).then(() => {
                cy.contains('.govuk-button', 'Finalise applications').click();
                cy.contains('.govuk-button', 'Yes, finalise now').click();
            });
        });
    });

    it('Will find an application when searching using an unaccented child first name', () => {

        cy.checkSession('school');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.wait(1);
        cy.get('.govuk-caption-l').should('include.text', 'The Telford Park School');

        //Add parent details
        cy.contains('Run a check for one parent or guardian').click();
        cy.get('#consent').check();
        cy.get('#submitButton').click();
        cy.url().should('include', '/Check/Enter_Details');
        cy.get('#FirstName').type(parentFirstName);
        cy.get('#LastName').type(parentLastName);
        cy.get('#EmailAddress').type(parentEmailAddress);
        cy.get('[id="DateOfBirth.Day"]').type('01');
        cy.get('[id="DateOfBirth.Month"]').type('01');
        cy.get('[id="DateOfBirth.Year"]').type('1990');
        cy.get('#identifierType-nino').check();
        cy.get('#NationalInsuranceNumber').type(NIN);
        cy.contains('button', 'Run check').click();

        //Not eligible outcome
        cy.get('p.govuk-notification-banner__heading', { timeout: 80000 }).should('include.text', 'The children of this parent or guardian are not eligible');
        cy.get('.govuk-notification-banner__title').should('include.text', 'Not eligible at time of check');
        cy.contains('button.govuk-button', 'Appeal now').click();

        //Enter child details
        cy.url().should('include', '/Enter_Child_Details');
        cy.get('[id="ChildList[0].FirstName"]').type(accentedChildFirstName);
        cy.get('[id="ChildList[0].LastName"]').type(childLastName);

        const childDob = getValidChildDob();

        cy.get('[id="ChildList[0].DateOfBirth.Day"]').type(childDob.day);
        cy.get('[id="ChildList[0].DateOfBirth.Month"]').type(childDob.month);
        cy.get('[id="ChildList[0].DateOfBirth.Year"]').type(childDob.year);

        cy.contains('button', 'Add another child').click();
        cy.contains('button', 'Remove').click();
        cy.contains('button', 'Save and continue').click();

        //Add supporting evidence or skip
        cy.get('h1').should('include.text', 'Send supporting evidence');
        cy.fixture('TestImage.png').then(fileContent => {
            cy.get('input[type="file"]').attachFile({
                fileContent,
                fileName: 'TestImage.png',
                mimeType: 'image/png'
            });
        });
        cy.contains('button', 'Attach evidence').click();

        //Check answers page
        cy.get('.govuk-heading-l').should('include.text', 'Check your answers before submitting');
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Name', `${parentFirstName} ${parentLastName}`);
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Date of birth', '1 January 1990');
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'National Insurance number', NIN);
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Email address', parentEmailAddress);
        cy.CheckValuesInSummaryCard(
            'Child 1 details',
            'Name',
            `${accentedChildFirstName} ${childLastName}`
        );
        cy.CheckValuesInSummaryCard('Evidence', "TestImage.png", "Uploaded");
        cy.contains('button', 'Save details').click();

        //Appeals Registered confirmation page
        cy.url().should('include', '/Check/AppealsRegistered');

        cy.get('.govuk-table tbody tr')
            .first()
            .find('td')
            .eq(1)
            .invoke('text')
            .should('not.be.empty')
            .then(text => text.trim())
            .as('referenceNumber');

        cy.get('@referenceNumber').then((ref) => {
            cy.log(`Reference number is: ${ref}`);
        });

        cy.get('a.signOut').click();
        cy.wait(1000);

        //Allows a user when logged into the LA portal to approve the application review
        //Log in a LA and navigate to Pending Applications
        cy.checkSession('LA');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.get('.govuk-caption-l').should('include.text', 'Telford And Wrekin Council');
        cy.contains('.govuk-link', 'Pending applications').click();

        //Approve Not Eligible Appeal Application from earlier
        cy.url().should('contain', 'Application/PendingApplications');

        cy.get<string>('@referenceNumber').then((ref) => {
            cy.scanPagesForNewValue(ref);
        });

        // First verify validation when no decision is selected
        cy.contains('.govuk-button', 'Save and continue').click();

        cy.contains('Select a decision').should('be.visible');

        cy.get('.govuk-error-summary')
            .should('contain.text', 'Select a decision');

        // Now select a decision
        cy.contains('Approve for expanded free school meals')
            .parent()
            .find('input[type="radio"]')
            .check();

        // Continue with approval
        cy.contains('.govuk-button', 'Save and continue').click();

        // Confirmation page
        cy.contains('.govuk-button', 'Approve now').click();

        //Search for approved application
        cy.visit('/home');
        cy.contains('Search all records').click();
        cy.url().should('contain', 'Application/SearchResults');

        cy.get('#Keyword').type(unaccentedChildFirstName);

        cy.contains('button.govuk-button', 'Apply filters').click();

        cy.url().should('include', 'Application/SearchResults');

        cy.get<string>('@referenceNumber').then((ref) => {
            cy.scanPagesForValue(ref);

            cy.url().should('include', 'Application');
            cy.get('body').should('contain.text', ref);
            cy.get('body').should('contain.text', 'Reviewed entitled');
        });

        cy.get('a.signOut').click();
        cy.wait(1000);

        //Allows a user when back logged into the School portal to finalise the application
        cy.checkSession('school');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.wait(1);
        cy.get('.govuk-caption-l').should('include.text', 'The Telford Park School');

        cy.contains('Finalise applications').click();
        cy.url().should('contain', 'Application/FinaliseApplications');
        cy.get<string>('@referenceNumber').then((ref) => {
            cy.findNewApplicationFinalise(ref).then(() => {
                cy.contains('.govuk-button', 'Finalise applications').click();
                cy.contains('.govuk-button', 'Yes, finalise now').click();
            });
        });
    });

    it('Will allow a school user to create an application that is eligible and submit an application', () => {
        cy.checkSession('school');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.wait(1);
        cy.get('.govuk-caption-l').should('include.text', 'The Telford Park School');

        //Add parent details
        cy.contains('Run a check for one parent or guardian').click();
        cy.get('#consent').check();
        cy.get('#submitButton').click();
        cy.url().should('include', '/Check/Enter_Details');
        cy.get('#FirstName').type(parentFirstName);
        cy.get('#LastName').type(parentLastName);
        cy.get('#EmailAddress').type(parentEmailAddress);
        cy.get('[id="DateOfBirth.Day"]').type('01');
        cy.get('[id="DateOfBirth.Month"]').type('01');
        cy.get('[id="DateOfBirth.Year"]').type('1990');
        cy.get('#identifierType-nino').check();
        cy.get('#NationalInsuranceNumber').type("nn123456c");
        cy.contains('button', 'Run check').click();

        //Eligible outcome page
        cy.get('.govuk-notification-banner__heading', { timeout: 80000 }).should('include.text', 'are eligible for free school meals.');
        cy.get('.govuk-notification-banner__title').should('include.text', 'Children eligible');
        cy.contains('button.govuk-button', "Continue to add child details").click();

        //Enter child details
        cy.url().should('include', '/Enter_Child_Details');
        cy.get('[id="ChildList[0].FirstName"]').type(childFirstName);
        cy.get('[id="ChildList[0].LastName"]').type(childLastName);

        const childDob = getValidChildDob();

        cy.get('[id="ChildList[0].DateOfBirth.Day"]').type(childDob.day);
        cy.get('[id="ChildList[0].DateOfBirth.Month"]').type(childDob.month);
        cy.get('[id="ChildList[0].DateOfBirth.Year"]').type(childDob.year);

        cy.contains('button', 'Save and continue').click();

        //Check answers page
        cy.get('.govuk-heading-l').should('include.text', 'Check your answers before submitting');
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Name', `${parentFirstName} ${parentLastName}`);
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Date of birth', '1 January 1990');
        cy.get('dd.govuk-summary-list__value')
            .eq(2)
            .invoke('text')
            .then(text => {
                const clean = text
                    .replace(/\u00A0/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                expect(clean).to.eq('NN123456C');
            });
        cy.CheckValuesInSummaryCard('Parent or guardian details', 'Email address', parentEmailAddress);
        cy.CheckValuesInSummaryCard('Child 1 details', "Name", childFirstName + " " + childLastName);
        cy.contains('button', 'Save details').click();

        //Applications Registered confirmation page
        cy.url().should('include', '/Check/ApplicationsRegistered');
    });

    it('Will prevent a child aged 19 at the beginning of the academic year from continuing', () => {

        cy.checkSession('school');
        cy.visit((Cypress.config().baseUrl ?? "") + "/home");
        cy.wait(1);
        cy.get('.govuk-caption-l').should('include.text', 'The Telford Park School');

        // Add parent details
        cy.contains('Run a check for one parent or guardian').click();
        cy.get('#consent').check();
        cy.get('#submitButton').click();

        cy.url().should('include', '/Check/Enter_Details');

        cy.get('#FirstName').type(parentFirstName);
        cy.get('#LastName').type(parentLastName);
        cy.get('#EmailAddress').type(parentEmailAddress);

        cy.get('[id="DateOfBirth.Day"]').type('01');
        cy.get('[id="DateOfBirth.Month"]').type('01');
        cy.get('[id="DateOfBirth.Year"]').type('1990');

        cy.get('#identifierType-nino').check();
        cy.get('#NationalInsuranceNumber').type("nn123456c");

        cy.contains('button', 'Run check').click();

        // Eligible outcome page
        cy.get('.govuk-notification-banner__heading', { timeout: 80000 })
            .should('include.text', 'are eligible for free school meals.');
        cy.get('.govuk-notification-banner__title').should('include.text', 'Children eligible');

        cy.contains('button.govuk-button', "Continue to add child details").click();

        // Enter child details
        cy.url().should('include', '/Enter_Child_Details');

        cy.get('[id="ChildList[0].FirstName"]').type(childFirstName);
        cy.get('[id="ChildList[0].LastName"]').type(childLastName);

        // Exactly 19 at academic year start - should fail
        const childDob = getInvalidChildDob();

        cy.get('[id="ChildList[0].DateOfBirth.Day"]').type(childDob.day);
        cy.get('[id="ChildList[0].DateOfBirth.Month"]').type(childDob.month);
        cy.get('[id="ChildList[0].DateOfBirth.Year"]').type(childDob.year);

        cy.contains('button', 'Save and continue').click();

        cy.url().should('include', '/Enter_Child_Details');

        cy.contains(
            'Child 1 must be under the age of 19 at the beginning of the academic year to be eligible'
        ).should('exist');
    });
});