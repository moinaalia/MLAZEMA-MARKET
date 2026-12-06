type StatusSales = {
  status: "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
  count: number;
  totalKmf: number | null;
};

export function summarizeOrders(groups: readonly StatusSales[]) {
  const delivered = groups.find((group) => group.status === "DELIVERED");
  return {
    orders: groups.reduce((sum, group) => sum + group.count, 0),
    rejectedOrders: groups.find((group) => group.status === "CANCELLED")?.count ?? 0,
    salesCount: delivered?.count ?? 0,
    salesKmf: delivered?.totalKmf ?? 0,
  };
}