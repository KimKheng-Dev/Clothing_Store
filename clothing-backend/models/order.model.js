export default (sequelize, DataTypes) => {
  const Order = sequelize.define(
    'Order',
    {
      order_id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      customer_id: {
        type: DataTypes.INTEGER,
        allowNull: true, // kept as null when a customer is deleted
      },
      employee_id: {
        type: DataTypes.INTEGER, // the admin who last changed the status
      },
      order_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      status: {
        type: DataTypes.ENUM('Pending', 'Confirmed', 'Out for Delivery', 'Delivered', 'Cancelled'),
        defaultValue: 'Pending',
      },
      total_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        get() {
          const value = this.getDataValue('total_amount');
          return value === null ? null : parseFloat(value);
        },
      },
    },
    {
      tableName: 'Orders',
      timestamps: false,
    }
  );

  Order.associate = ({ Customer, Order_Item, Payment }) => {
    Order.belongsTo(Customer, {
      foreignKey: 'customer_id',
      as: 'customer',
    });

    Order.hasMany(Order_Item, {
      foreignKey: 'order_id',
      as: 'order_items',
    });

    Order.hasOne(Payment, {
      foreignKey: 'order_id',
      as: 'payment',
    });
  };

  return Order;
};
