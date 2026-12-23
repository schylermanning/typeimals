# Typeimals: Virtual Pet Desktop Application

**Role & Objective:**
Act as an expert software architect and full-stack desktop application developer. I am starting a new project and need you to create the initial project structure, scaffolding, and foundational architecture for a background desktop utility/game called "Typeimals".

Please review the following project context, technical requirements, and game mechanics. Once you have read them, please provide the initial setup commands, proposed folder structure, and a breakdown of the core configuration files and architecture needed to start development.

## 🎮 PROJECT OVERVIEW

The game is a lightweight, background virtual pet desktop application. It features customizable animals that sit on the user's screen. As the user types on their computer globally (in any application), the virtual animal types along on its own keyboard. The app tracks the user's keystrokes, acting as a productivity tracker where keystrokes equal points. Points unlock new accessories, clothing, or animations.

## 🛠 TECHNICAL REQUIREMENTS

* **Language:** TypeScript
* **Framework:** Electron, Tauri, or Deno Desktop (please recommend the best one to generate `.exe` for Windows and `.app/.dmg` for macOS, considering the need for global keystroke tracking and transparent overlay windows).
* **Version Control:** Git (will be pushed to a private GitHub Repository).
* **Distribution:** Must be built with future Steam distribution in mind from day one.
* **Future-proofing:** The architecture must be modular to support future updates, expansions, and DLC (some free, some paid).
* **Data Persistence:** The game must constantly auto-save the user's progress, unlocked items, and settings to ensure a seamless experience across sessions.

## 🖥 CORE APPLICATION BEHAVIOR

* **Background Utility:** Runs unobtrusively in the background as a standalone application without stealing focus or interfering with normal desktop activities.
* **Settings & System Tray:** The application should be manageable via the system tray or taskbar. Settings include:
* Changing the active animal.
* Changing the appearance or theme of the animals.
* Enabling/disabling sound effects.
* Enabling/disabling notifications.
* Toggling whether the animal is always visible on the screen (Always-on-Top).
* An option to reset the animal's progress and start over from the beginning.


* **Tutorial/Help:** A section to guide new users on how to interact with the animals and understand the scoring system.

## 🕹 GAME MECHANICS & LOGIC

* **Global Keystroke Tracking:** The app hooks into OS-level keystrokes to track the total number of keystrokes as the user types on their desktop globally (Mac or Windows).
* **Progression System:** As the user gets more points (keystrokes), the animal unlocks new accessories, clothing, or animations.
* **Feedback System:** Provide optional visual and auditory feedback based on typing performance, such as on-screen animations, sound effects, and notifications.

## 🎨 ASSET ARCHITECTURE & ANIMATION

* **Modular Design:** Animals should be modular, allowing for easy customization and the addition of new accessories, clothing, and animations without affecting core functionality. Some customizations are specific to each animal, while others are universal (applicable to all animals).
* **Consistent Structure:** All animals will have consistent body proportions and joint placements to ensure smooth animation and easy swapping of sprites.
* **Sprite Animation:** Simple 2D sprite sheets (one for each animal).
* **Frame Requirements:** Each sprite sheet has exactly 4 frames. Each frame must be consistent in size and alignment to ensure smooth animation transitions. The animal's head and hands must remain in the exact same relative position across all frames.
1. **Idle:** Hands hovering above the keyboard.
2. **Starting to type:** Hands moving down onto the keyboard.
3. **Typing:** Hands actively pressing the keys.
4. **Aggressive typing:** Hands pounding on the keyboard (triggered by fast typing/high WPM).



## 🚀 YOUR TASK: INITIAL SCAFFOLDING

Based on the above requirements, please provide:

1. **Framework Recommendation:** Briefly state whether we should use Electron, Tauri, or Deno Desktop for this specific use case (global keystroke tracking + transparent UI overlays + Steam integration) and why.
2. **Setup Commands:** The exact terminal/CLI commands to initialize the project and install necessary core dependencies (including libraries for global keyboard hooking and local storage).
3. **Folder Structure:** A detailed ASCII folder tree showing how the source code, assets, layers, and configuration files should be logically organized to support the modular asset system and desktop architecture.
4. **Core Architecture Plan:** A brief explanation of how we will technically handle the OS-level global keyboard hook, transparent window rendering, and the modular layered sprite rendering system (e.g., HTML Canvas vs DOM layers).