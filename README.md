# Tyrant Tree

A zoomable tree of dinosaurs, birds included, built with MongoDB, React, Vite, and PBDB.org.

## Running without live database:
The database stored in the data folder both in the root and within the client has the same data as the one seeded into our MongoDB cluster, so this solution is functionally identical to using the live server
1. Install Node.js 22 or newer.
2. Open folder with VScode and create a new terminal
3. In the terminal:

       cd client
       npm install
       npm run dev

4. Open the link it prints (usually http://localhost:5173).

## Using live server:
Using the live server requires the `.env` files for our cluster, these are provided in the project zip file in our respective submissions, but in case they are not provided within one of the submissions, they should be available within the project files of the group leader, Syed Saif Karim
1. In the main folder create a new terminal:

       npm install
       node server.js

2. Now make another terminal while the previous one runs the server
3. In the terminal:

       cd client
       npm install
       npm run dev

4. Open the link it prints and now the bottom-left corner of the website should say "Live database".

## Re-creating cluster:
If our cluster, for whatever reason, does not work, it may require recreating it in a new Atlas cluster. These instructions are also relevant if one needs to re-create the database with new parameters in the `fetch-pbdb.js` file
1. Take your cluster's `.env` file and put it in the root folder of the project
2. In the same folder, create a new terminal:

       npm install
       node scripts/fetch-pbdb.js
       node scripts/seed.js
       node server.js

3. In order for the client to access the database, create a new file called `.env` in the client folder
4. Enter the following within the file

       VITE_API_URL=http://localhost:3000/api/taxa

5. Then create the remaining files required to run the front-end by running the following commands in a new terminal:

       cd client
       npm install
       npm run dev

6. Open the link it prints and on the bottom-left corner of the website should say "Live database".
