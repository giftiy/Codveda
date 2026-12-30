import { DataTypes, Sequelize } from 'sequelize';
import { config } from '../config.js';

export const sequelize = new Sequelize(config.databaseUrl, {
  logging: false,
  define: { underscored: true },
});

const id = { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true };

export const User = sequelize.define(
  'User',
  {
    id,
    name: { type: DataTypes.STRING(80), allowNull: false },
    email: { type: DataTypes.STRING(254), allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('user', 'admin'), allowNull: false, defaultValue: 'user' },
  },
  {
    // The hash is only loaded when a query asks for it: User.scope('withPassword').
    defaultScope: { attributes: { exclude: ['passwordHash'] } },
    scopes: { withPassword: {} },
  },
);

export const Category = sequelize.define(
  'Category',
  { id, name: { type: DataTypes.STRING(50), allowNull: false, unique: true } },
  { timestamps: false },
);

export const Product = sequelize.define(
  'Product',
  {
    id,
    name: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: true } },
    description: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: 0 },
      // PostgreSQL returns DECIMAL as text to keep precision; the API returns a number.
      get() {
        return Number(this.getDataValue('price'));
      },
    },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  },
  {
    indexes: [
      { fields: ['category_id', 'created_at'] }, // filter by category, newest first
      { fields: ['created_at'] }, // default listing order
      { fields: ['owner_id'] }, // cascade when a user is deleted
    ],
  },
);

Category.hasMany(Product, { foreignKey: { name: 'categoryId', allowNull: false }, onDelete: 'RESTRICT' });
Product.belongsTo(Category, { as: 'category', foreignKey: { name: 'categoryId', allowNull: false } });

User.hasMany(Product, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
Product.belongsTo(User, { as: 'owner', foreignKey: { name: 'ownerId', allowNull: false } });
