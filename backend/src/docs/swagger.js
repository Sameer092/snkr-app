import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SNKR API',
      version: '1.0.0',
      description: 'Production-level sneaker e-commerce REST API',
      contact: { name: 'SNKR Team', email: 'api@sneakers.app' },
    },
    servers: [
      { url: 'http://localhost:5001/api', description: 'Development' },
      { url: 'https://api.sneakers.app/api', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Product: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string' },
            brand: { type: 'string' },
            price: { type: 'number' },
            salePrice: { type: 'number' },
            images: { type: 'array', items: { type: 'object' } },
            ratingsAverage: { type: 'number' },
            totalStock: { type: 'number' },
          },
        },
        Order: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            orderNumber: { type: 'string' },
            orderStatus: { type: 'string' },
            totalAmount: { type: 'number' },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: { type: 'array', items: {} },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                pages: { type: 'integer' },
              },
            },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Products', description: 'Product management' },
      { name: 'Cart', description: 'Shopping cart operations' },
      { name: 'Orders', description: 'Order management' },
      { name: 'Wishlist', description: 'Wishlist management' },
    ],
  },
  apis: ['./src/domains/**/*.routes.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
