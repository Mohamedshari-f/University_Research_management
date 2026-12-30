# URTMS REST API Documentation

Base URL: `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <JWT_TOKEN>`

## Authentication (`/api/auth`)
- `POST /auth/login` — Authenticate with `{ email, password }`; returns `{ token, user, profile }`.
- `GET /auth/me` — Get current authenticated user and role profile.
- `PUT /auth/profile` — Update own `firstName`, `lastName`, `phone`.
- `PUT /auth/change-password` — Update own password.

## Administration (`/api/admin`)
- `GET /admin/departments` — List all departments & academic programs.
- `POST /admin/departments` *(admin)* — Create department.
- `PUT /admin/departments/:id` *(admin)* — Update department.
- `DELETE /admin/departments/:id` *(admin)* — Delete department.
- `GET /admin/users` *(admin, coordinator)* — List users (paginated, filterable by `role`, `search`, `isActive`).
- `POST /admin/users` *(admin)* — Create user account & linked role profile.
- `PUT /admin/users/:id` *(admin)* — Update user & role.
- `PATCH /admin/users/:id/toggle-status` *(admin)* — Activate/deactivate user.
- `GET /admin/activity-logs` *(admin, coordinator)* — Audit trail.
- `GET /admin/settings` & `PUT /admin/settings` *(admin)* — Platform configuration.

## Students & Supervisors
- `GET /students`, `GET /students/:id`, `POST /students`, `PUT /students/:id`, `DELETE /students/:id`
- `GET /supervisors`, `GET /supervisors/:id`, `POST /supervisors`, `PUT /supervisors/:id`, `POST /supervisors/assign`

## Proposals & Reviews (`/api/proposals`)
- `GET /proposals` — Role-scoped list with search/status filters.
- `GET /proposals/:id` — Full proposal + review history.
- `POST /proposals` *(student)* — Create Draft or Submitted proposal.
- `PUT /proposals/:id` — Edit Draft/Revision Required or resubmit.
- `POST /proposals/:id/upload` — Attach PDF/DOCX (`multipart/form-data`, field `file`).
- `POST /proposals/:id/assign-reviewers` *(coordinator, admin)* — Assign reviewers.
- `POST /proposals/:id/review` — Submit review & approval/revision/rejection decision.

## Research Projects & Supervision
- `GET /projects`, `GET /projects/:id`, `POST /projects`, `PUT /projects/:id`
- `POST /projects/:id/milestones`, `PUT /projects/:id/milestones/:milestoneId`, `DELETE /projects/:id/milestones/:milestoneId`
- `GET /supervision/progress-reports`, `POST /supervision/progress-reports`, `PUT /supervision/progress-reports/:id/review`
- `GET /supervision/meetings`, `POST /supervision/meetings`, `PUT /supervision/meetings/:id`

## Thesis, Evaluations & Defenses
- `GET /theses`, `GET /theses/:id`, `POST /theses` *(multipart upload)*
- `POST /theses/:id/review`, `POST /theses/:id/assign-examiners`, `POST /theses/:id/evaluate`, `GET /theses/evaluations`
- `GET /defenses`, `POST /defenses`, `PUT /defenses/:id`

## Documents, Notifications, Dashboard & Reports
- `GET /documents`, `POST /documents`, `GET /documents/:id/download`, `DELETE /documents/:id`
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id`
- `GET /dashboard/summary` — Role-scoped KPIs, charts, upcoming defenses, recent activities.
- `GET /reports/overview?reportType=...` — Filterable institutional reports (`students`, `supervisors`, `proposals`, `projects`, `progress`, `theses`, `departments`).
