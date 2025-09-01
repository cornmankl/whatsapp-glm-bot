# WhatsApp Business Bot with GLM-4.5 - Chrome Extension

## Project Overview

This is a Chrome extension that integrates GLM-4.5 AI into WhatsApp Web to provide automated responses and business workflow automation. The extension adds a bot interface directly into the WhatsApp Web UI, allowing users to configure automation rules, manage message templates, track analytics, and control privacy settings.

### Key Technologies
- **Manifest V3**: Chrome Extension architecture
- **GLM-4.5**: AI model for intelligent responses (via Open BigModel API)
- **JavaScript**: Core logic for both background and content scripts
- **CSS**: Custom styling for the bot UI overlay

### Architecture
1. **Background Script** (`background.js`): 
   - Manages extension state, settings, and data persistence using `chrome.storage.local`
   - Handles message passing between content script and extension
   - Implements workflow execution logic
   - Makes API calls to GLM-4.5 for AI responses

2. **Content Script** (`content.js`):
   - Injects the bot UI directly into WhatsApp Web
   - Observes DOM changes to detect new messages
   - Interacts with WhatsApp Web's UI to send messages
   - Manages all user interactions with the bot interface

3. **Stylesheet** (`styles.css`):
   - Provides custom styling for the bot UI overlay
   - Ensures responsive design for different screen sizes

4. **Manifest** (`manifest.json`):
   - Defines extension permissions, content scripts, and background service worker
   - Specifies host permissions for WhatsApp Web and GLM API

## Features

- AI Integration with GLM-4.5 for intelligent responses
- Workflow Automation with customizable conditions and actions
- Template Management for saving and reusing message templates
- Audience Management for contacts and data export
- Analytics Dashboard for tracking performance metrics
- Privacy Controls to blur sensitive information

## Configuration

1. Open WhatsApp Web
2. Click the green bot button (bottom right)
3. Go to Settings
4. Enter your GLM API key from [Open BigModel](https://open.bigmodel.cn/)
5. Configure workflows and templates

## Development Conventions

- Uses Chrome Extension Manifest V3
- Stores all data in `chrome.storage.local`
- Follows a modular approach with separate functions for UI, data handling, and business logic
- Uses CSS for all styling with a responsive design
- Implements privacy controls to protect user data

## Building and Running

This is a Chrome Extension that runs directly in the browser. There are no build steps required.

### Installation
1. Clone or download this repository
2. Go to `chrome://extensions` in Chrome
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the extension folder

### Loading in Chrome
1. Navigate to `chrome://extensions`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked"
4. Select the directory containing this extension's files

## Usage

### Creating Workflows
1. Go to Workflows tab
2. Click "Add Workflow"
3. Set condition (e.g., keyword "price")
4. Set action (e.g., reply with template)
5. Save workflow

### Using Templates
1. Go to Templates tab
2. Click "Add Template"
3. Enter template name and content
4. Save template

### Broadcasting
1. Go to Dashboard
2. Click "Quick Broadcast"
3. Select template and recipients
4. Send broadcast

## Privacy

This extension processes messages locally. Your API key is stored securely in Chrome storage.

## License

MIT License