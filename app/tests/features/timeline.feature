Feature: Timeline Visualization
  As a ZoneMinder user
  I want to view events on a timeline
  So that I can see patterns and browse events chronologically

  Background:
    Given I am logged into zmNinjaNg
    When I navigate to the "Timeline" page

  @all
  Scenario: Timeline loads with data elements or empty state
    Then I should see the timeline container
    And I should see the timeline visualization or empty state

  @all
  Scenario: Quick date range buttons update the displayed range
    Then I should see quick date range options
    When I click a quick date range option
    Then the date filters should update

  @all
  Scenario: Click event on timeline navigates to detail
    Given there are events on the timeline
    When I click on an event in the timeline
    Then I should navigate to the event detail page

  @all
  Scenario: Filter timeline by monitor
    When I click the monitor filter button
    Then I should see monitor filter options
    When I select a monitor from the filter
    Then the timeline should show only that monitor's events

  @all
  Scenario: Filter timeline by event cause
    When I open the timeline filters
    And I select the "Motion Detected" event cause
    Then the timeline cause filter should show "Motion Detected"
    And I should see the timeline visualization or empty state

  @all
  Scenario: Clear in the timeline filters turns every filter off
    When I open the timeline filters
    And I select the "Motion Detected" event cause
    And I click a quick date range option
    And I click Clear in the timeline filters
    Then the timeline filters should show no active filter
    And I should see the timeline visualization or empty state

  @all
  Scenario: The quick range X clears only the date range
    When I open the timeline filters
    And I select the "Motion Detected" event cause
    And I click a quick date range option
    And I clear the timeline quick range
    Then the timeline quick range clear should be gone
    And the timeline cause filter should show "Motion Detected"

  @all
  Scenario: Alarm markers switch decides whether alarm frames are fetched
    Given there are events on the timeline
    When I set the alarm markers switch to "off"
    And I reload the timeline while watching alarm frame requests
    Then the alarm markers switch should be "off"
    And no alarm frame request should have been made
    When I set the alarm markers switch to "on"
    Then an alarm frame request should be made

  @all
  Scenario: Hiding a monitor row takes it out of the timeline and the monitor filter
    Given there are events on the timeline
    When I hide the first monitor row on the timeline
    Then that monitor should no longer have a timeline row
    And the timeline monitor filter should leave out that monitor

  @all
  Scenario: Unticking All in the timeline monitor filter selects no monitors
    Given there are events on the timeline
    When I untick All in the timeline monitor filter
    Then the timeline should show no events

  @ios-phone @android
  Scenario: Phone layout has scrollable timeline and accessible controls
    Given the viewport is mobile size
    Then the timeline controls should be accessible
    And the timeline should be scrollable
    And no element should overflow the viewport horizontally
