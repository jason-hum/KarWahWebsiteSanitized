# Quick Reference

This document provides a quick reference for various features of the E-Commerce Website.

## Product URL SEO

Product URLs now include sanitized descriptions for better SEO while maintaining full backward compatibility.

-   **URL Format**: `/products/[item_number]/[sanitized_description]`
-   **Example**: `/products/12345/beans-mung-peeled-split-55-lb`
-   **Backward Compatibility**: Old URLs without the description still work.

## Mobile Navigation

The mobile navigation has been refactored to use a bottom navigation bar and a simplified top bar.

-   **Routes**: The main routes are `/` (Home), `/catalog` (Catalog), `/account/saved` (List), `/orders` (Orders), and `/account` (Account).
-   **Components**: The new components include `MobileBottomNav`, `AccountHub`, `CatalogMobileSearch`, and `SavedProductsGuestState`.
-   **Guest Empty States**: The Orders and List pages now have guest empty states with clear calls to action.

## Promotions

The promotions system allows for the creation and management of various types of promotions.

-   **Admin Interface**: The admin interface provides a comprehensive set of tools for managing promotions.
-   **Customer-Facing Page**: The public promotions page dynamically displays active promotions with smart filtering.
-   **Smart Filtering**: The system filters promotions by active status, date ranges, customer restrictions, and redemption limits.

## Reorder Feature

The reorder feature allows customers to quickly reorder items from their previous orders.

-   **API Endpoints**: The feature is supported by two API endpoints: `/api/reorder/preview` and `/api/reorder/commit`.
-   **Pricing Hierarchy**: The pricing logic follows a clear hierarchy: OverridePrice, PriceGroup adjustments, and Customer adjustments.
-   **Cart Merge Semantics**: The system supports both "merge" and "replace" modes for the cart.

## Mobile Topbar

The mobile topbar has been refactored to provide a cleaner mobile experience.

-   **Home Page**: The home page has a custom topbar that collapses on scroll, and a floating cart button appears if the cart has items.
-   **Other Pages**: Other pages have a standard topbar, and the floating cart button is always visible on the Catalog, Saved, and Orders pages if the cart has items.
-   **Language Access**: Mobile users can change the language from the topbar or the account hub.
