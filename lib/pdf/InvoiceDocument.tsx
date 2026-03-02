import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { OrderPdfData } from "@/lib/pdf/types";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 11,
    color: "#1c1c1c",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 700,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  metaLabel: {
    fontSize: 10,
    color: "#555",
  },
  section: {
    marginTop: 12,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 4,
  },
  contactLine: {
    fontSize: 10,
    marginBottom: 2,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#dddddd",
    paddingBottom: 4,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  columnSku: {
    width: "12%",
    fontWeight: 600,
    fontSize: 10,
  },
  columnDescription: {
    width: "52%",
    fontSize: 10,
  },
  columnQty: {
    width: "9%",
    fontSize: 10,
    textAlign: "right",
  },
  columnUnit: {
    width: "13%",
    fontSize: 10,
    textAlign: "right",
  },
  columnLine: {
    width: "14%",
    fontSize: 10,
    textAlign: "right",
  },
  summary: {
    marginTop: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#ebebeb",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  summaryLabel: {
    fontSize: 10,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
});

const formatCurrency = (value: number, currency = "CAD") =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency,
  }).format(value / 100);

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const renderContactInfo = (order: OrderPdfData) => {
  const lines = [
    order.customerName,
    order.contactName,
    order.contactEmail,
    order.contactPhone,
  ].filter(Boolean);

  return (
    <>
      {lines.map((line, index) => (
        <Text key={`contact-line-${index}`} style={styles.contactLine}>
          {line}
        </Text>
      ))}
    </>
  );
};

const InvoicePage = ({ order }: { order: OrderPdfData }) => (
  <Page size="A4" style={styles.page}>
    <View style={styles.headerRow}>
      <Text style={styles.title}>Order Summary</Text>
      <Text>{`#${order.orderId}`}</Text>
    </View>
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>Date: {formatDate(order.createdAt)}</Text>
      <Text style={styles.metaLabel}>Status: {order.status}</Text>
    </View>
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>
        Currency: {order.currency || "CAD"}
      </Text>
    </View>

    <View style={styles.section}>
      <Text style={styles.sectionLabel}>Contact</Text>
      {renderContactInfo(order)}
      {order.billingAddress && (
        <>
          <Text style={[styles.sectionLabel, { marginTop: 4 }]}>
            Billing Address
          </Text>
          <Text style={styles.contactLine}>{order.billingAddress}</Text>
        </>
      )}
      {order.comments && (
        <>
          <Text style={[styles.sectionLabel, { marginTop: 4 }]}>Notes</Text>
          <Text style={styles.contactLine}>{order.comments}</Text>
        </>
      )}
    </View>

    <View style={styles.section}>
      <Text style={styles.sectionLabel}>Items</Text>
      <View style={styles.tableHeader}>
        <Text style={styles.columnSku}>SKU</Text>
        <Text style={styles.columnDescription}>Description</Text>
        <Text style={styles.columnQty}>Qty</Text>
        <Text style={styles.columnUnit}>Unit</Text>
        <Text style={styles.columnLine}>Line</Text>
      </View>
      {order.items.length ? (
        order.items.map((item, index) => (
          <View key={`item-${index}`} style={styles.tableRow}>
            <Text style={styles.columnSku}>{item.sku ?? "—"}</Text>
            <Text style={styles.columnDescription}>{item.description}</Text>
            <Text style={styles.columnQty}>{item.qty}</Text>
            <Text style={styles.columnUnit}>
              {formatCurrency(item.unitPrice, order.currency)}
            </Text>
            <Text style={styles.columnLine}>
              {formatCurrency(item.lineTotal, order.currency)}
            </Text>
          </View>
        ))
      ) : (
        <Text>No items recorded.</Text>
      )}
    </View>

    <View style={styles.summary}>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Subtotal</Text>
        <Text>{formatCurrency(order.totals.subtotal, order.currency)}</Text>
      </View>
      {order.totals.discount > 0 && (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Discount</Text>
          <Text>
            {formatCurrency(-order.totals.discount, order.currency)}
          </Text>
        </View>
      )}
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Tax</Text>
        <Text>{formatCurrency(order.totals.tax, order.currency)}</Text>
      </View>
      <View style={styles.totalRow}>
        <Text style={styles.summaryLabel}>Total</Text>
        <Text>
          {formatCurrency(
            order.totals.totalAfterDiscount ?? order.totals.total,
            order.currency
          )}
        </Text>
      </View>
    </View>
  </Page>
);

const InvoiceDocument = ({ orders }: { orders?: OrderPdfData[] }) => {
  const payloads = orders && orders.length ? orders : [];

  if (!payloads.length) {
    return (
      <Document>
        <Page size="A4" style={styles.page}>
          <Text>No orders selected.</Text>
        </Page>
      </Document>
    );
  }

  return (
    <Document>
      {payloads.map((order) => (
        <InvoicePage order={order} key={order.orderId} />
      ))}
    </Document>
  );
};

export default InvoiceDocument;
