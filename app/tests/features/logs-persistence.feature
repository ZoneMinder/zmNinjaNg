@web
Feature: Saved app logs (web)
  App log entries are saved in IndexedDB on every platform, web included.
  The Logs page lists them, pages through them, and Clear asks first.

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

  Scenario: A range on the App tab pages through saved entries
    Given I am logged into zmNinjaNg
    When I navigate to the "Logs" page
    And I trigger 1100 sample log entries
    And I pick the past 4 hours Logs range
    Then the App tab lists a page of saved entries with Load more
    When I tap Load more on the App tab
    Then the App tab lists more saved entries than before

  Scenario: The ZM tab lists server logs newest first and loads older pages
    Given I am logged into zmNinjaNg
    When I navigate to the "Logs" page
    And I open the ZM tab and note the server's first page of logs
    Then the ZM logs are listed newest first
    And Load more fetches the next page when the server has one
