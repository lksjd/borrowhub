# BorrowHub

A full-stack community lending platform that enables people to borrow and lend everyday items, encouraging resource sharing, reducing unnecessary purchases, and promoting sustainable consumption.

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-092E20?logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

## Overview

BorrowHub connects item owners with people who need to borrow items temporarily. Users can publish listings, discover items, request bookings, save favorites, and leave reviews.

Built as a portfolio project, BorrowHub focuses on maintainable backend architecture, REST API design, relational data modeling, authentication, and frontend integration.

## Features

- User registration and email-based authentication with JWT access and refresh tokens.
- User profiles and authenticated account management.
- Item listings with categories, conditions, images, and ownership controls.
- Item discovery with filtering and ordering.
- Borrower-initiated booking requests and owner-side booking management.
- Favorites for saving items.
- Reviews and aggregated item ratings.
- Protected frontend routes and authenticated API requests.
- Backend and frontend automated tests.


## Screenshots

### Home Page

Browse available items and discover items shared by the community.

![Home Page](docs/screenshots/home.png)

### Item Details

View item information, images, ratings and booking options.

![Item Details](docs/screenshots/item-details.png)

### My Bookings

Manage borrowing and lending requests.

![My Bookings](docs/screenshots/bookings.png)

### User Profile

View and manage personal profile information.

![User Profile](docs/screenshots/profile.png)


## Technology Stack

| Layer | Technologies |
| --- | --- |
| Backend | Python, Django, Django REST Framework |
| Frontend | React, Vite, JavaScript, React Router, Axios |
| Database | PostgreSQL, psycopg |
| Authentication | Simple JWT |
| API tooling | django-filter, drf-spectacular |
| Version control | Git, GitHub |

## Architecture

```text
React frontend
      |
      | HTTP / JSON (REST API)
      v
Django REST Framework
      |
      | Django ORM
      v
PostgreSQL
```

The frontend handles user interaction and navigation. The backend manages authentication, authorization, validation, business rules, and persistence.

## Project Structure

```text
BorrowHub/
├── backend/          # Django project, API, models and tests
├── frontend/         # React application and frontend tests
└── README.md
```

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Git

Use versions compatible with the project's dependency files.

### 1. Clone the repository

Copy the repository URL from GitHub and run:

```bash
git clone <repository-url>
cd <repository-directory>
```

### 2. Configure the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows (PowerShell):

```powershell
.\.venv\Scripts\Activate.ps1
```

On macOS or Linux:

```bash
source .venv/bin/activate
```

Install the backend dependencies from the project's requirements file:

```bash
python -m pip install -r requirements.txt
```

Create a PostgreSQL database and configure the backend environment variables according to the Django settings. If an environment template is provided, copy it to `.env` and replace the example values with your local configuration.

The configuration should include the Django secret key, debug setting, database credentials, and allowed frontend origins as required by the project settings. Never commit real credentials or secret keys.

From the directory containing `manage.py`, run:

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The default Django development server is available at `http://127.0.0.1:8000/`.

### 3. Configure the frontend

Open a separate terminal from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

If the repository does not contain a package lock file, use `npm install` instead of `npm ci`.

Configure the frontend API base URL to point to the running Django backend, using the environment variable or API client configuration defined in the project.

The default Vite development server is available at `http://localhost:5173/`.

## Core Business Workflow

1. An owner creates an item listing.
2. A borrower discovers the item and submits a booking request.
3. The owner manages the incoming request.
4. The borrowing process is tracked through the booking system.
5. Reviews and ratings provide feedback on borrowing experiences.

## Technical Highlights

- **Custom user model:** email-based authentication using Django's `AbstractBaseUser` and a custom user manager.
- **JWT authentication:** access and refresh token handling, with refresh token blacklisting on logout.
- **Reusable query logic:** custom Django managers and querysets encapsulate filtering, annotations, and related-object loading.
- **Database integrity:** constraints enforce rules such as unique favorites and case-insensitive email uniqueness.
- **Query optimization:** `select_related`, `prefetch_related`, `Exists`, and aggregate annotations support efficient item retrieval.
- **Separation of concerns:** serializers, views, models, permissions, and frontend API modules have distinct responsibilities.

## API

The backend exposes a versioned REST API. Core resources include accounts, items, categories, bookings, favorites, and reviews.

The project uses Django REST Framework and drf-spectacular for API schema tooling. Consult the backend URL configuration for the exact API routes and any configured Swagger or ReDoc interface.

## Testing

Run backend tests from the directory containing `manage.py`:

```bash
python manage.py test
```

For the frontend, inspect the available npm scripts:

```bash
cd frontend
npm run
```

Run the test script defined in `package.json` (for example, `npm test` if a `test` script is configured).

The frontend production build can be checked with:

```bash
npm run build
```

## Screenshots

<!-- Add actual application screenshots here after capturing them from the running application. -->

## Author

**Zapryan Dinkov**

Full-stack portfolio project built with Django and React.
