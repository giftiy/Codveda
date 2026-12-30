import { DataTypes, Sequelize } from 'sequelize';
import { config } from './config.js';

export const sequelize = new Sequelize(config.databaseUrl, {
  logging: false,
  define: { underscored: true },
});

export const TASK_STATUSES = ['todo', 'in_progress', 'done'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];

const id = { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true };
const requiredKey = (name) => ({ name, allowNull: false });

export const User = sequelize.define(
  'User',
  {
    id,
    name: { type: DataTypes.STRING(80), allowNull: false },
    email: { type: DataTypes.STRING(254), allowNull: false, unique: true, validate: { isEmail: true } },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('member', 'admin'), allowNull: false, defaultValue: 'member' },
    // Increased when the password changes, which ends every older session.
    tokenVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  },
  {
    // The hash is only loaded when a query asks for it: User.scope('withPassword').
    defaultScope: { attributes: { exclude: ['passwordHash'] } },
    scopes: { withPassword: {} },
  },
);

export const Project = sequelize.define('Project', {
  id,
  name: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: true } },
  description: { type: DataTypes.STRING(500), allowNull: false, defaultValue: '' },
});

export const Membership = sequelize.define(
  'Membership',
  {
    projectId: { type: DataTypes.INTEGER, primaryKey: true },
    userId: { type: DataTypes.INTEGER, primaryKey: true },
  },
  // The primary key covers lookups by project; this index covers "projects of a user".
  { updatedAt: false, indexes: [{ fields: ['user_id'] }] },
);

export const Task = sequelize.define(
  'Task',
  {
    id,
    title: { type: DataTypes.STRING(150), allowNull: false, validate: { notEmpty: true } },
    description: { type: DataTypes.STRING(2000), allowNull: false, defaultValue: '' },
    status: { type: DataTypes.ENUM(...TASK_STATUSES), allowNull: false, defaultValue: 'todo' },
    priority: { type: DataTypes.ENUM(...TASK_PRIORITIES), allowNull: false, defaultValue: 'medium' },
    dueDate: { type: DataTypes.DATEONLY },
    completedAt: { type: DataTypes.DATE },
  },
  {
    indexes: [{ fields: ['project_id', 'status'] }, { fields: ['assignee_id', 'status'] }],
    hooks: {
      beforeSave(task) {
        if (task.changed('status')) task.completedAt = task.status === 'done' ? new Date() : null;
      },
    },
  },
);

export const Message = sequelize.define(
  'Message',
  { id, body: { type: DataTypes.STRING(1000), allowNull: false } },
  { updatedAt: false, indexes: [{ fields: ['project_id', 'id'] }] },
);

export const Notification = sequelize.define(
  'Notification',
  {
    id,
    text: { type: DataTypes.STRING(400), allowNull: false },
    read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { updatedAt: false, indexes: [{ fields: ['user_id', 'id'] }] },
);

export const Activity = sequelize.define(
  'Activity',
  {
    id,
    action: { type: DataTypes.STRING(40), allowNull: false },
    subject: { type: DataTypes.STRING(150), allowNull: false },
  },
  { updatedAt: false, indexes: [{ fields: ['project_id', 'id'] }] },
);

Project.belongsTo(User, { as: 'owner', foreignKey: requiredKey('ownerId'), onDelete: 'CASCADE' });
Project.belongsToMany(User, { as: 'members', through: Membership, foreignKey: 'projectId', otherKey: 'userId' });
User.belongsToMany(Project, { as: 'projects', through: Membership, foreignKey: 'userId', otherKey: 'projectId' });

Project.hasMany(Task, { foreignKey: requiredKey('projectId'), onDelete: 'CASCADE' });
Task.belongsTo(Project, { as: 'project', foreignKey: requiredKey('projectId') });
Task.belongsTo(User, { as: 'assignee', foreignKey: 'assigneeId', onDelete: 'SET NULL' });
Task.belongsTo(User, { as: 'creator', foreignKey: 'creatorId', onDelete: 'SET NULL' });

Project.hasMany(Message, { foreignKey: requiredKey('projectId'), onDelete: 'CASCADE' });
Message.belongsTo(User, { as: 'author', foreignKey: requiredKey('authorId'), onDelete: 'CASCADE' });

User.hasMany(Notification, { foreignKey: requiredKey('userId'), onDelete: 'CASCADE' });
Notification.belongsTo(Project, { foreignKey: 'projectId', onDelete: 'CASCADE' });

Project.hasMany(Activity, { foreignKey: requiredKey('projectId'), onDelete: 'CASCADE' });
Activity.belongsTo(User, { as: 'actor', foreignKey: 'actorId', onDelete: 'SET NULL' });
