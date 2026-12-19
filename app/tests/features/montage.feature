Feature: Montage Live Grid
  As a ZoneMinder user
  I want to see all monitors in a live montage grid
  So that I can view multiple camera feeds simultaneously

  Background:
    Given I am logged into zmNinjaNg
    When I navigate to the "Montage" page

  @all
  Scenario: Tile menu opens the monitor info popover
    Then I should see at least 1 monitor in montage grid
    When I open the first tile's menu and choose monitor details
    Then the info popover should show a resolution and the capture settings

  @all
  Scenario: Montage grid shows monitor feeds with names
    Then I should see at least 1 monitor in montage grid
    And each montage cell should show a monitor name label

  @all
  Scenario: Tap monitor in montage navigates to detail
    Then I should see at least 1 monitor in montage grid
    When I click into the first monitor detail page
    Then I should see the monitor player

  @web
  Scenario: Montage tile is keyboard-focusable and Enter opens its detail page
    Then I should see at least 1 monitor in montage grid
    When I focus the first montage tile with the keyboard
    And I press Enter on the focused montage tile
    Then I should see the monitor player

  @all
  Scenario: Snapshot download from montage
    Then I should see at least 1 monitor in montage grid
    When I click the snapshot button on the first montage monitor
    Then the snapshot should be saved successfully

  @ios-phone @android
  Scenario: Phone portrait shows 1-2 columns with readable feeds
    Given the viewport is mobile size
    Then I should see at least 1 monitor in montage grid
    And no element should overflow the viewport horizontally

  @web
  Scenario: Montage grid lays out tiles in more than one column at tablet width
    Given the viewport is tablet size
    Then I should see at least 1 monitor in montage grid
    And the montage grid should lay out tiles in more than one column

  @all
  Scenario: Hide a monitor from the montage view via the kebab menu
    Then I should see at least 1 monitor in montage grid
    When I capture the first montage monitor id
    And I open the montage kebab menu
    And I open the montage show-monitors submenu
    And I uncheck the visibility for the captured monitor
    Then the captured monitor tile should not be present in the montage grid
    When I reload the current page
    Then I should see at least 1 monitor in montage grid
    And the captured monitor tile should not be present in the montage grid
    When I open the montage kebab menu
    And I open the montage show-monitors submenu
    And I check the visibility for the captured monitor
    Then the captured monitor tile should be present in the montage grid

  @all
  Scenario Outline: Montage renders exactly the selected number of columns
    Then I should see at least 1 monitor in montage grid
    When I set the montage column count to <cols>
    Then the montage grid should render <cols> columns

    Examples:
      | cols |
      | 2    |
      | 5    |

  @web
  Scenario: Montage arrangements follow the selected group
    Then I should see at least 1 monitor in montage grid
    When I record whether two montage groups are selectable
    And I select montage group A and apply 2 columns
    And I select montage group B and apply 3 columns
    And I re-select montage group A
    Then the montage layout should show 2 columns for group A
    When I reload the current page
    And I re-select montage group A
    Then the montage layout should show 2 columns for group A

  @web
  Scenario: The edit-mode scroll pad scrolls the grid without reordering monitors
    Then I should see at least 1 monitor in montage grid
    When I set the montage column count to 1
    Then the montage scroll pad should be hidden
    When I enter montage edit mode
    Then the montage scroll pad should be visible
    When I record the montage grid scroll position and tile order
    And I tap the montage scroll pad down button
    Then the montage grid should have scrolled down
    And the montage tile order should be unchanged
    When I tap the montage scroll pad top button
    Then the montage grid should be scrolled to the top
    When I leave montage edit mode
    Then the montage scroll pad should be hidden

  @web
  Scenario: The kebab menu shows and hides the scroll pad outside edit mode
    Then I should see at least 1 monitor in montage grid
    And the montage scroll pad should be hidden
    When I toggle the montage scroll pad from the menu
    Then the montage scroll pad should be visible
    When I toggle the montage scroll pad from the menu
    Then the montage scroll pad should be hidden

  @web
  Scenario: Montage tile shows the new-events badge and opens filtered events
    Then I should see at least 1 monitor in montage grid
    When I seed old watermarks for montage monitors with events
    And I reload the current page
    Then I should see at least 1 monitor in montage grid
    And a montage tile should show the new-events badge
    When I click the events button on a badged montage tile
    Then the events page should open filtered to that monitor since the watermark

  @web
  Scenario: A template lays the monitors out in its shape, and edit mode swaps two from the swap menu
    Then I should see at least 6 monitor in montage grid
    When I pick the montage template "t1" from the layout menu
    Then the first montage tile should be about 3 times as wide as the second
    And the layout menu should offer Save layout
    When I pick the montage template "t6" from the layout menu
    Then the template t6 right column should end level with its bottom row
    And the montage layout button should read "T6"
    When I enter montage edit mode
    And I swap the first montage tile with the second from its swap menu
    Then the first two montage tiles should have swapped places
    When I leave montage edit mode
    And I set the montage column count to 2
    Then the montage grid should render 2 columns

  @web
  Scenario: A locked template hides the monitors past its cells and keeps its tiles still, and the lock outlasts a column layout
    Then I should see at least 2 monitor in montage grid
    When I note how many montage tiles there are
    And I toggle the montage template lock from the layout menu
    Then the montage template lock icon should be hidden
    When I pick the montage template "t3" from the layout menu
    Then the montage template lock icon should be visible
    And the montage should show the noted tiles up to 6
    And the locked montage template should fill the visible grid height
    When I refresh the page
    Then the montage template lock icon should be visible
    And the locked montage template should fill the visible grid height
    When I enter montage edit mode
    Then the first montage tile should have no resize handle
    And the first montage tile's swap menu should list the other noted monitors with thumbnails
    And the first montage tile's swap menu should fit a short window and scroll to its last monitor
    When I leave montage edit mode
    And I toggle the montage template lock from the layout menu
    Then the montage template lock icon should be hidden
    And the montage should show the noted tiles up to 6
    When I toggle the montage template lock from the layout menu
    And I set the montage column count to 2
    Then the montage should show all the noted tiles
    And the montage template lock icon should be hidden
    When I pick the montage template "t3" from the layout menu
    Then the montage template lock icon should be visible

  # A locked cell empties when its monitor goes; Fill empty cells puts the
  # monitors in no cell into the empty ones, in montage order.
  @web
  Scenario: [A87] Fill empty cells puts the free monitors into a locked template's empty cells
    Then I should see at least 2 monitor in montage grid
    When I note how many montage tiles there are
    And I open the montage kebab menu
    And I open the montage show-monitors submenu
    And I hide every montage show-monitors entry but the first
    And I toggle the montage template lock from the layout menu
    And I pick the montage template "t3" from the layout menu
    Then the montage should show 5 empty template cells
    When I open the montage kebab menu
    And I open the montage show-monitors submenu
    And I show every hidden montage show-monitors entry
    Then the montage should show 5 empty template cells
    When I fill the empty montage template cells from the layout menu
    Then the montage should show the noted tiles up to 6

  # A bottom sheet with no height cap ran off the top of a short phone, taking
  # its title, close button and first presets with it (refs #643 P8-3).
  @web
  Scenario: [A39] The montage Layout sheet fits a short phone and scrolls to its last template
    Given the viewport is 360 by 640
    When I open the montage layout menu
    Then the montage layout sheet should show its close button and first preset
    And the montage layout sheet should scroll to its last template and apply it

  @web
  Scenario: [A39] The montage Layout menu fits a short window and applies its last template
    Given the viewport is 1024 by 500
    When I open the montage layout menu
    Then the montage layout menu should fit the window and apply its last template
