# OmniChat

OmniChat is a "MacOS native-like" application that unifies your messaging experience. It aggregates **Slack**, **Discord**, **Telegram** and **Gmail** into a single, sleek interface, allowing you to switch between services seamlessly without cluttering your desktop with multiple windows.

Beyond just aggregation, OmniChat integrates a powerful **AI Assistant** powered by Google's **Gemini 3.1 Flash-Lite**, offering advanced features like in-context message refinement and a dedicated chat interface.

## Features

### 1. Unified Messaging Interface
- **All-in-One**: Access Slack, Discord, Telegram and Gmail from a single window.
- **Sidebar Navigation**: Switch between services instantly with a click.
- **Session Persistence**: Stay logged in across app restarts.

### 2. "Slick" Native UI
- **Glassmorphism**: Modern, translucent design with blur effects that feels right at home on macOS.
- **Dark Mode**: Deep dark theme (`bg-gray-950`) for reduced eye strain.
- **Smooth Animations**: Polished transitions and hover effects.

### 3. Advanced AI Integration (Gemini)
- **General Chat**: A dedicated AI Assistant panel powered by **Gemini 3.1 Flash-Lite** for high-speed queries and assistance.
- **"Refine with AI"**: Right-click on any text input in your messaging apps to instantly polish, fix grammar, or rewrite your message using AI.
- **Catch Up**: Get a summary of the messages that you received recently.

### 4. Smart Notifications
- **Unified Badges**: See unread counts for all services directly in the sidebar.
- **Advanced Polling**: Intelligent detection ensures accurate unread counts for Telegram, even when the window title doesn't update.

## Privacy and Security

- The operating system encrypts your Gemini API key (Keychain on macOS). The key never goes to the app window or to a messaging page. If the computer has no secure storage, OmniChat keeps the key only until you quit.
- OmniChat keeps the 100 newest messages that it sees, as plain text on your computer. To delete them, open **Settings** and click **Delete saved messages**.
- **Catch Up** sends up to 50 of these messages to Gemini. **Refine with AI** sends the text that you select. OmniChat sends nothing to Gemini until you use one of these functions or the AI chat.
- Links in a messaging app open in your browser. Sign-in pages stay in OmniChat.
- Each service has its own session. A service can use notifications, the camera, the microphone, the clipboard and full screen. OmniChat refuses all other permissions.

## Technical Stack

- **Electron**: Desktop shell.
- **React**: UI and component management.
- **TypeScript**: Type-safe development.
- **Tailwind CSS v4**: Modern, utility-first styling.
- **Vite**: Lightning-fast build tool.

## Getting Started

### Prerequisites
- Node.js 22.12 or later.
- A Google Gemini API Key (get one from Google AI Studio).

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/demirelo/omnichat.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in development mode:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

### Checks

`npm run check` does the type check, the lint, the tests and a build. The same checks run on GitHub for each pull request.

| Folder | Contents |
| --- | --- |
| `electron/` | Main process: windows, settings and calls to Gemini |
| `shared/` | List of services and the rules for links |
| `src/` | The app window (React) |
| `tests/` | Tests |

## About

OmniChat was built to solve the fragmentation of modern communication. By bringing your most essential chat tools under one roof and augmenting them with AI, it streamlines your workflow and keeps you focused.

---
*Built with ❤️ by the OmniChat Team*
