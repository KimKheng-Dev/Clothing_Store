/** The steps an admin can take from each status. Delivered and cancelled orders are final. */
export const NEXT_STATUSES = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Out for Delivery", "Cancelled"],
  "Out for Delivery": ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export const ORDER_STATUSES = Object.keys(NEXT_STATUSES);
