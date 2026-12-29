# Tyrant Tree (React front-end)

A zoomable tree of dinosaurs, birds included,, built with React and Vite.

## Run it (saved data, no database needed)
1. Install Node.js 22 or newer.
2. Put this `client` folder inside your `fossil-tree-app` folder, next to `server.js`.
3. In the VS Code terminal:

       cd client
       npm install
       npm run dev

4. Open the link it prints (usually http://localhost:5173).

## Use the MongoDB backend instead
1. In the main folder, with the `.env` file (MONGODB_URI) in place: `npm install`, then `node server.js`.
2. In `client`, copy `.env.example` to `.env` and delete the `#` before `VITE_API_URL`.
3. Restart `npm run dev`. The bottom-left corner should say "Live database".

## Files (for explaining the project)
| File | What it does |
| --- | --- |
| `src/Welcome.jsx`, `src/welcome.css` | Welcome page, About us and footer |
| `src/App.jsx` | Page layout, search, shortcut buttons |
| `src/TreeCanvas.jsx` | Draws the tree; zoom, drag, click |
| `src/InfoPanel.jsx` | Details box, with Wikipedia picture and summary |
| `src/tree.js` | Builds the tree from the list and positions the branches |
| `src/data.js` | Loads from the server or the example file |
| `src/styles.css` | Colours and layout |
