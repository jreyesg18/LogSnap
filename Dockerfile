FROM node:20-alpine

WORKDIR /app

# Instalar dependencias
COPY package*.json ./
RUN npm install --production

# Copiar código fuente
COPY . .

# Puerto de la app
EXPOSE 3000

# Arrancar la app
CMD ["node", "app.js"]
