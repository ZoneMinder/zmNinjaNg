@web
Feature: Persistent log file (web)
  On web, persistence is a no-op. The Logs page must still let the user
  see entries, and the Clear button must show a confirmation dialog.

  Scenario: Clear confirmation appears and clears in-memory buffer
    Given I am logged into zmNinjaNg
    When I navigate to the "Logs" page
    And I trigger a sample log entry via the "App" component
    Then the Logs page should show at least one entry
    When I tap the Clear button
    Then a Clear confirmation dialog should appear
    When I confirm Clear
    Then the Logs page should show no entries

  Scenario: A date range keeps only entries inside it
    Given I am logged into zmNinjaNg
    When I navigate to the "Logs" page
    And I trigger a sample log entry via the "App" component
    And I pick the past 4 hours Logs range
    Then the Logs page should show at least one entry
    When I set the Logs range end to the year 2000
    Then the Logs page should show no entries
    When I clear the Logs range
    Then the Logs page should show at least one entry

  Scenario: The ZM tab lists server logs newest first and loads older pages
    Given I am logged into zmNinjaNg
    When I navigate to the "Logs" page
    And I open the ZM tab and note the server's first page of logs
    Then the ZM logs are listed newest first
    And Load more fetches the next page when the server has one
