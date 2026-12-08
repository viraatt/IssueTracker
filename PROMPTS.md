# Project Prompts

**Project:** isuTracker  
**Framework:** MERN (MongoDB, Express, React, Node.js)

---

## Prompt 1
setup a mern folder structure with server and client. in server build user and issue models in mongoose and add jwt auth using http-only cookies (register, login, logout, me). hash passwords with bcrypt and add auth middleware.

---

## Prompt 2
now add protected crud routes for issues. users should only see, edit, and delete their own issues. also support search by title and filtering by status and priority on the get route.

---

## Prompt 3
build a clean minimal react frontend with vite and tailwind. hook it up to the backend with credentials enabled for cookies. add login/register pages, protected route, and a dashboard to create, edit, delete, search, and filter issues.

---

## Prompt 4
the search query crashes with a 500 error if someone types special regex characters like brackets, and clearCookie needs matching options to clear properly on logout. fix both and check ownership validation on update/delete.
