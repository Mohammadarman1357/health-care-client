# 🏥 Health Care — Modern Healthcare & Doctor Appointment Platform

<p align="center">
  <strong>A modern, full-stack healthcare platform connecting patients, doctors, and healthcare providers through a seamless digital experience.</strong>
</p>

<p align="center">
  <a href="https://healthcarearman.vercel.app/">
    <img src="https://img.shields.io/badge/Live%20Demo-Visit%20Health%20Care-0D9488?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <img src="https://img.shields.io/badge/Next.js-Frontend-000000?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Stripe-Payments-635BFF?style=for-the-badge&logo=stripe&logoColor=white" alt="Stripe" />
</p>

---

## 🌐 Live Application

**Live Website:** [https://healthcarearman.vercel.app/](https://healthcarearman.vercel.app/)

Health Care is a modern healthcare management and doctor appointment platform designed to simplify how patients discover doctors, schedule consultations, manage medical information, and access healthcare services online.

The platform provides dedicated experiences for patients, doctors, and administrators, combining appointment scheduling, digital prescriptions, payment processing, and healthcare management into one centralized application.

## ✨ Overview

Health Care aims to make healthcare services more accessible through an intuitive, secure, and responsive digital platform.

Instead of managing appointments, patient information, doctor schedules, and payments across disconnected systems, Health Care brings these workflows together in one place.

The platform follows a separated frontend and backend architecture, allowing each application to evolve independently while communicating through REST APIs.

### What makes Health Care useful?

- Find and explore healthcare professionals.
- Discover doctors based on specialties and availability.
- Schedule online or in-person consultations.
- Manage appointments from dedicated dashboards.
- Process appointment payments through Stripe.
- Manage digital prescriptions and medical history.
- Support real-time communication workflows.
- Provide administrative tools for healthcare operations.

---

## 🚀 Core Features

### 👤 Patient Experience

- Patient registration and authentication.
- Personalized patient dashboard.
- Patient profile management.
- Doctor discovery and search.
- Browse medical specialties.
- Explore doctor profiles and consultation information.
- Book doctor appointments.
- Manage upcoming and previous appointments.
- View appointment details and statuses.
- Access digital prescriptions.
- Manage medical history and health information.
- Manage family member profiles where enabled.
- Appointment notifications.
- Review doctors after eligible appointments.
- Secure access to personal healthcare information.

### 🩺 Doctor Portal

- Dedicated doctor dashboard.
- Doctor profile management.
- Professional information and qualifications.
- Specialty management.
- Doctor verification workflow.
- Appointment request management.
- Accept or reject appointment requests.
- Availability and schedule management.
- Consultation fee management.
- Patient appointment history.
- Digital prescription management.
- Earnings and payment information.
- Patient reviews and ratings.

### 🛡️ Admin Dashboard

- Centralized administrative dashboard.
- Patient and doctor management.
- Doctor verification and approval workflows.
- Hospital and clinic management.
- Medical specialty management.
- Appointment oversight.
- Review moderation.
- Platform content management.
- System configuration.
- Administrative activity monitoring.

### 📅 Appointment Management

Health Care provides an organized appointment management workflow.

Supported consultation categories include:

- Online consultations.
- Scheduled telemedicine appointments.
- In-person or chamber consultations.

Appointment workflows include:

1. Discover a doctor.
2. View doctor details and availability.
3. Select a consultation type.
4. Choose an available date and time.
5. Submit the appointment request.
6. Complete payment when required.
7. Track appointment status.
8. Access consultation information.

Booking operations should validate availability on the backend and prevent conflicting reservations.

### 💳 Stripe Payment Integration

Health Care includes Stripe as its online payment integration.

Stripe provides a secure payment infrastructure for supported appointment-payment workflows.

Payment-related capabilities include:

- Stripe Checkout integration.
- Secure payment initiation.
- Appointment payment association.
- Transaction references.
- Payment status tracking.
- Payment confirmation through verified server-side events.
- Payment history.
- Failed and cancelled payment handling.
- Webhook-based payment verification.

**Payment security:** Payment completion must be verified by the backend using Stripe's verified webhook events or an equivalent trusted server-side verification flow. The frontend must never independently mark an appointment as paid.

Stripe availability, supported payment methods, and currency depend on the Stripe account and its regional eligibility.

### 📄 Digital Prescriptions

- Create digital prescriptions.
- Associate prescriptions with authorized patients and appointments.
- Include medication information and instructions.
- View prescription history.
- Print prescriptions.
- Download prescriptions where PDF generation is configured.

### 🖼️ Image Management

ImgBB integration supports public-facing image hosting, including:

- Patient profile images.
- Doctor profile images.
- Hospital logos.
- Specialty images.
- Website banners and other public assets.

Sensitive medical documents and private healthcare records should not be uploaded to public image-hosting services.

### 🔔 Notifications

The notification architecture supports relevant platform events, including:

- Appointment requests.
- Appointment confirmations.
- Appointment cancellations.
- Appointment updates.
- Prescription notifications.
- Doctor verification updates.
- Other important account activities.

### 📱 Responsive Experience

The interface is designed to support:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile devices.

---

## 🧰 Technology Stack

| Category | Technology |
|---|---|
| Frontend Framework | Next.js |
| UI Library | React |
| Language | JavaScript / JSX |
| Styling | Tailwind CSS v4 |
| Component Library | HeroUI v3 |
| Animations | Motion |
| Icons | Gravity UI Icons |
| Backend Runtime | Node.js |
| Backend Framework | Express.js |
| Backend Language | JavaScript ES Modules |
| Database | MongoDB Atlas |
| Authentication | Better Auth |
| Payments | Stripe |
| Image Hosting | ImgBB |
| Communication | REST APIs |
| Real-time Infrastructure | WebSocket / Socket.IO where configured |
| Video Consultation | WebRTC architecture |
| Deployment | Vercel and a separately hosted backend |

---

## 🏗️ System Architecture

Health Care uses a separated client-server architecture.

The Next.js frontend handles the user interface and client-side interactions, while the Express backend manages authentication integration, business logic, API requests, database operations, payment verification, and protected resources.

```mermaid
flowchart TD
    U[Patients / Doctors / Admins]

    subgraph FRONTEND["Frontend — Vercel"]
        N[Next.js Application]
        UI[React + Tailwind CSS + HeroUI]
        DASH[Role-Based Dashboards]
        N --> UI
        N --> DASH
    end

    subgraph BACKEND["Backend — Node.js / Express"]
        API[REST API]
        AUTH[Better Auth]
        RBAC[Authentication & Authorization]
        BOOK[Appointment Services]
        PAY[Stripe Payment Services]
        UP[Image Upload Services]
        RT[Real-Time Communication]
    end

    DB[(MongoDB Atlas)]
    STRIPE[Stripe]
    IMGBB[ImgBB]
    RTC[WebRTC / Signaling]

    U --> N
    N --> API
    API --> AUTH
    API --> RBAC
    API --> BOOK
    API --> PAY
    API --> UP
    API --> RT

    AUTH --> DB
    RBAC --> DB
    BOOK --> DB
    PAY --> STRIPE
    PAY --> DB
    UP --> IMGBB
    RT --> RTC
    API --> DB
```

### Architecture Principles

- Frontend and backend are independently maintained.
- Backend APIs are responsible for business logic.
- MongoDB is accessed through the backend.
- Authentication and authorization are enforced server-side.
- Stripe payment verification is performed server-side.
- Sensitive data is protected through authorization and ownership checks.
- External integrations are isolated into dedicated services.

---

## 📂 Project Structure

The project follows a separate frontend and backend structure.

```text
health-care/
│
├── health-care-client/
│   ├── app/
│   │   ├── (public)/
│   │   ├── (auth)/
│   │   ├── dashboard/
│   │   └── ...
│   │
│   ├── components/
│   ├── hooks/
│   ├── contexts/
│   ├── services/
│   ├── lib/
│   ├── public/
│   ├── package.json
│   └── .env.local
│
├── health-care-server/
│   ├── src/
│   │   ├── config/
│   │   ├── auth/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── sockets/
│   │   └── app.js
│   │
│   ├── package.json
│   └── .env
│
├── .gitignore
└── README.md
```

*Note: This is the intended architectural overview. Refer to the actual repository for the current implementation and exact directory names.*

---

## ⚙️ Getting Started

Follow these instructions to run the application locally.

### Prerequisites

Install the following:

- [Node.js](https://nodejs.org/)
- [npm](https://www.npmjs.com/)
- [MongoDB Atlas](https://www.mongodb.com/products/platform/atlas-database)
- [Stripe Account](https://stripe.com/)
- [ImgBB API Key](https://api.imgbb.com/)

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

```bash
cd health-care
```

### 2. Configure the Backend

```bash
cd health-care-server
npm install
```

Create a `.env` file in the backend directory.

```env
# Server
PORT=5000
NODE_ENV=development

# Frontend URL
CLIENT_URL=http://localhost:3000

# MongoDB
MONGODB_URI=your_mongodb_connection_string
MONGODB_DB_NAME=health_care

# Better Auth
BETTER_AUTH_SECRET=your_secure_random_secret
BETTER_AUTH_URL=http://localhost:5000

# ImgBB
IMGBB_API_KEY=your_imgbb_api_key

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_signing_secret
```

Add any additional environment variables required by the actual backend configuration.

### 3. Configure the Frontend

Open another terminal:

```bash
cd health-care-client
npm install
```

Create `.env.local` in the frontend directory.

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Add other public configuration values only when required by the frontend.

### 4. Run the Backend

From `health-care-server`:

```bash
npm run dev
```

### 5. Run the Frontend

From `health-care-client`:

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

**Note:** The commands above assume the respective package files define these scripts. If the repository uses different script names, follow the scripts in each `package.json`.

---

## 💳 Stripe Configuration

Health Care uses Stripe for online payment processing.

### Step 1 — Create a Stripe Account

Visit:

https://dashboard.stripe.com/

Create or sign in to your Stripe account.

### Step 2 — Get API Keys

Navigate to:

**Stripe Dashboard → Developers → API keys**

For local development, use Stripe test-mode credentials.

Configure:

```env
STRIPE_SECRET_KEY=sk_test_...
```

Keep secret keys exclusively on the backend.

### Step 3 — Configure the Webhook

Navigate to:

**Stripe Dashboard → Developers → Webhooks**

For local testing, Stripe CLI can forward webhook events to your backend.

Example:

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook
```

Copy the webhook signing secret returned by the CLI:

```env
STRIPE_WEBHOOK_SECRET=whsec_...
```

The webhook URL above is an example. Use the actual webhook route implemented by the backend.

### Step 4 — Verify Payments

The backend should:

1. Receive the Stripe webhook.
2. Verify the Stripe signature using the raw request body.
3. Identify the associated payment or appointment.
4. Confirm the payment event is valid.
5. Update the transaction status safely.
6. Prevent duplicate event processing.
7. Update the associated appointment only after successful verification.

### Important Payment Security

- Never expose `STRIPE_SECRET_KEY` to the frontend.
- Never trust frontend payment-success messages.
- Verify webhook signatures.
- Use idempotent payment processing.
- Validate transaction and appointment ownership.
- Use HTTPS in production.
- Do not store raw card information in MongoDB.

Official documentation:

- [Stripe Documentation](https://docs.stripe.com/)
- [Stripe Checkout](https://docs.stripe.com/checkout)
- [Stripe Webhooks](https://docs.stripe.com/webhooks)

---

## 🗄️ Database

Health Care uses MongoDB Atlas for persistent application data.

The database is responsible for storing application information such as:

- User accounts and authentication records.
- Patient profiles.
- Doctor profiles.
- Hospital information.
- Medical specialties.
- Appointments.
- Doctor availability.
- Prescriptions.
- Medical history.
- Family member information.
- Reviews and ratings.
- Notifications.
- Payment records.
- Transaction references.
- Verification records.
- Administrative audit logs.

Database operations are handled through the backend.

Use appropriate indexes, validation, and ownership checks to maintain data integrity and protect sensitive information.

---

## 🔐 Authentication & Security

Authentication is integrated using Better Auth.

Security considerations include:

- Secure authentication and session management.
- Role-based access control.
- Server-side authorization.
- Protected API endpoints.
- Resource ownership verification.
- Request validation.
- Secure CORS configuration.
- Rate limiting.
- Environment variable protection.
- Safe payment processing.
- Restricted access to medical information.
- Audit logging for sensitive administrative actions.

Healthcare information is sensitive. The application should follow privacy-conscious engineering practices and applicable legal requirements.

No regulatory compliance certification is implied by this project documentation.

---

## 🚀 Deployment

### Frontend — Vercel

The public frontend is deployed on Vercel.

**Live Application:**

https://healthcarearman.vercel.app/

General deployment steps:

1. Push the frontend source code to GitHub.
2. Import the repository into Vercel.
3. Select the Next.js application as the root directory.
4. Configure the production environment variables.
5. Set `NEXT_PUBLIC_API_URL` to the deployed backend API URL.
6. Deploy the application.
7. Verify authentication, API communication, and production navigation.

### Backend — Separate Hosting

The Express backend must run as a separate service on a Node.js-compatible hosting provider.

Configure:

```env
NODE_ENV=production
PORT=5000
CLIENT_URL=https://healthcarearman.vercel.app
MONGODB_URI=your_production_mongodb_uri
MONGODB_DB_NAME=health_care
BETTER_AUTH_SECRET=your_production_secret
BETTER_AUTH_URL=https://your-backend-domain.com
IMGBB_API_KEY=your_imgbb_api_key
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_production_webhook_secret
```

Update the frontend:

```env
NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api
```

Configure the production Stripe webhook to point to the actual deployed backend webhook endpoint.

**Deployment requirements:**

- Configure production CORS origins.
- Use HTTPS.
- Configure secure cookies correctly.
- Keep secrets in hosting-provider environment settings.
- Verify MongoDB network access.
- Configure Stripe production credentials separately from test credentials.
- Verify backend health and webhook delivery.
- Test the complete appointment and payment workflow after deployment.

---

## 🧪 Quality & Reliability

The application should be verified across important user workflows.

| Area | Verification |
|---|---|
| Authentication | Registration, login, logout, sessions |
| Authorization | Patient, doctor, and admin permissions |
| Doctor Discovery | Search, filtering, doctor profiles |
| Appointments | Availability, booking, cancellation |
| Booking Integrity | Conflicting and duplicate reservations |
| Payments | Stripe checkout and webhook verification |
| Prescriptions | Creation, access, and history |
| Notifications | Relevant appointment and account updates |
| Uploads | Image validation and hosting |
| Security | Protected APIs and ownership checks |
| Responsive UI | Mobile, tablet, and desktop |
| Deployment | Production frontend/backend communication |

---

## 🛣️ Future Enhancements

Potential areas for continued development:

- Advanced hospital and clinic management.
- Additional payment methods for supported regions.
- Improved telemedicine experience.
- Appointment reminder automation.
- Advanced doctor analytics.
- Enhanced patient health timelines.
- Multi-language support.
- More comprehensive reporting.
- Expanded accessibility features.
- Additional healthcare integrations.

---

## ⚠️ Important Notes

- Some features depend on external service credentials and infrastructure.
- Stripe payments require valid Stripe account configuration and verified webhook handling.
- WebRTC calls may require TURN infrastructure for reliable connectivity across restrictive networks.
- Email-based workflows require a configured email delivery provider.
- Public deployment availability does not automatically mean every backend integration is configured.
- Never use real patient information for development or testing without appropriate authorization and safeguards.

---

## 👨‍💻 Developer

**Mohammad Arman**

Full-Stack Developer | Next.js | MERN Stack | SaaS Development

Health Care is developed with a focus on modern web engineering, maintainable architecture, user experience, and secure healthcare workflows.

---

## 📄 License

This project is developed for educational and development purposes.

Add an explicit open-source license file before redistributing the project under an open-source license.

---

<p align="center">
  <strong>Health Care</strong>
  <br />
  Making healthcare access simpler, smarter, and more connected.
  <br /><br />
  Developed by <strong>Mohammad Arman</strong>
  <br />
  <a href="https://healthcarearman.vercel.app/">Visit Live Application</a>
</p>