# Mobile Habit Tracker

A mobile-optimized habit tracker with a modern dark theme design and complete habit management functionality.

## Features

### Habit Management
- ✅ Add new habits with name, description, and frequency (daily/weekly/custom)
- ✅ Edit existing habits
- ✅ Delete habits with confirmation dialog
- ✅ Reset streak for any habit

### Tracking & Progress
- ✅ One-tap to mark habits as complete/incomplete
- ✅ Visual indicators for completion status
- ✅ Automatic streak tracking (consecutive days completed)
- ✅ Daily completion percentage
- ✅ Comprehensive summary dashboard showing:
  - Total number of habits
  - Habits completed today
  - Overall completion rate
  - Best streak across all habits

### User Interface
- ✅ Modern dark theme with purple/blue gradients
- ✅ Mobile-first responsive design
- ✅ Bottom navigation bar for easy thumb access
- ✅ Live digital clock updating in real-time
- ✅ Current date display
- ✅ Empty state UI when no habits exist
- ✅ Smooth animations and transitions
- ✅ Card-based layout
- ✅ Modal forms for adding/editing habits
- ✅ Confirmation dialogs for destructive actions

### Data Persistence
- ✅ All data stored in localStorage
- ✅ Persists across browser refresh and closing
- ✅ Automatic data migration for updates

## Tech Stack

- **HTML5** - Semantic markup
- **CSS3** - Modern styling with gradients, flexbox, and grid
- **Vanilla JavaScript** - No frameworks required
- **localStorage API** - Client-side data persistence

## Getting Started

1. Clone this repository
2. Open `index.html` in a web browser
3. Start tracking your habits!

No build process or dependencies required - just open and use.

## Browser Support

Works on all modern browsers including:
- iOS Safari
- Chrome Mobile
- Chrome Desktop
- Firefox
- Safari Desktop
- Edge

## Usage

### Adding a Habit
1. Tap the `+` button in the bottom navigation
2. Enter habit name (required)
3. Add description (optional)
4. Select frequency (daily, weekly, or custom)
5. Tap "Add Habit"

### Marking Habits Complete
- Tap the "Mark Complete" button on any habit card
- The button will change to "✓ Completed" and turn green
- Streak counter will update automatically
- Tap again to unmark if needed

### Managing Habits
- **Edit**: Tap the ✏️ icon to edit habit details
- **Reset Streak**: Tap the 🔄 icon to reset the streak counter
- **Delete**: Tap the 🗑️ icon to permanently delete a habit

### Viewing Progress
Check the summary card at the top to see:
- Your total number of habits
- How many you've completed today
- Your completion percentage
- Your best streak

## Project Structure

```
habit-tracker/
├── index.html      # Main HTML structure
├── styles.css      # All styling and animations
├── app.js          # Application logic and data management
└── README.md       # Documentation
```

## License

MIT License - feel free to use this project for personal or commercial purposes.
