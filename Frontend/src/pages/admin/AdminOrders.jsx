import OrdersTable from "../../components/OrdersTable";

export default function AdminOrders() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Admin - Orders</h1>
      <OrdersTable endpoint="/admin/orders" detailsPath="/admin/orders" showCustomer />
    </div>
  );
}
