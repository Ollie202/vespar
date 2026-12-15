FROM node:22-slim

WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm install --fetch-retries=5 --fetch-retry-mintimeout=2000
COPY web/ ./

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_GNOWEB_URL
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_GNOWEB_URL=$VITE_GNOWEB_URL

RUN npm run build

EXPOSE 3000
CMD ["node", "server.js"]
