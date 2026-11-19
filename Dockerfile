FROM node:24-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8000
COPY requirements.lock ./
RUN pip install --no-cache-dir -r requirements.lock
COPY mecanica_fluidos ./mecanica_fluidos
COPY backend ./backend
COPY --from=frontend /app/frontend/dist ./frontend/dist
RUN useradd --create-home appuser
USER appuser
EXPOSE 8000
CMD ["python", "-m", "backend.run"]
