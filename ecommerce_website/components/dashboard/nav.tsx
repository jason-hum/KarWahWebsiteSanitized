import * as React from "react";
import {
  Dashboard as DashboardIcon,
  ReceiptLong as OrdersIcon,
  PeopleAlt as CustomersIcon,
  Inventory2 as ProductsIcon,
  QueryStats as InventoryHealthIcon,
  InsertPhoto as FilesIcon,
  AssignmentInd as AccountsIcon,
  LocalOffer as LocalOfferIcon,
  LibraryBooks as BlogIcon,
  Person as AccountIcon,
  ShoppingCart as ShoppingCartIcon,
  Favorite as FavoriteIcon,
  ListAlt as ListAltIcon,
  Edit as EditIcon,
  PersonAdd as PersonAddIcon,
} from "@mui/icons-material";

import { NavItem } from "./DashboardShell";

export const adminNavItems: NavItem[] = [
  { key: "dashboard", href: "/dashboard", icon: <DashboardIcon fontSize="small" /> },
  { key: "orders", href: "/dashboard/orders", icon: <OrdersIcon fontSize="small" /> },
  { key: "carts", href: "/dashboard/carts", icon: <ShoppingCartIcon fontSize="small" /> },
  { key: "customers", href: "/dashboard/customers", icon: <CustomersIcon fontSize="small" /> },
  { key: "products", href: "/dashboard/products", icon: <ProductsIcon fontSize="small" /> },
  {
    key: "inventory_health",
    href: "/dashboard/inventory-health",
    icon: <InventoryHealthIcon fontSize="small" />,
  },
  { key: "files", href: "/dashboard/files", icon: <FilesIcon fontSize="small" /> },
  {
    key: "account_requests",
    href: "/dashboard/account-requests",
    icon: <AccountsIcon fontSize="small" />,
    badge: "new",
  },
  {
    key: "invite_admin",
    href: "/dashboard/create-admin",
    icon: <PersonAddIcon fontSize="small" />,
  },
  { key: "account", href: "/dashboard/account", icon: <AccountIcon fontSize="small" /> },
  { key: "promotions", href: "/dashboard/promotions", icon: <LocalOfferIcon fontSize="small" /> },
  { key: "blogs", href: "/dashboard/blogs", icon: <BlogIcon fontSize="small" /> },
  { key: "content", href: "/dashboard/content", icon: <EditIcon fontSize="small" /> },
];

export const clientNavItems: NavItem[] = [
  { key: "orders", href: "/orders", icon: <OrdersIcon fontSize="small" /> },
  { key: "purchase_orders", href: "/purchase-orders", icon: <ListAltIcon fontSize="small" /> },
  { key: "cart", href: "/cart", icon: <ShoppingCartIcon fontSize="small" /> },
  { key: "saved", href: "/saved", icon: <FavoriteIcon fontSize="small" /> },
  { key: "account", href: "/account", icon: <AccountIcon fontSize="small" /> },
];
