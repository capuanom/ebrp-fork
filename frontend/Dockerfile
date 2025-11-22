# Use an official Node.js runtime as a parent image
FROM node:18

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json files to the container
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy the rest of the application files to the container
COPY . .

# Expose Vite dev server port
EXPOSE 3000

# Start Vite dev server (much lighter than react-scripts)
CMD ["npm", "run", "dev"]
