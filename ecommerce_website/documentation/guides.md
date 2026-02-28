# Guides

This document provides a collection of guides for various aspects of the E-Commerce Website.

## Mobile Navigation

The mobile navigation is designed to be intuitive and easy to use.

-   **Bottom Navigation**: A 5-tab bottom navigation bar provides access to the core sections of the site: Home, Catalog, List, Orders, and Account.
-   **Top Bar**: The top bar is minimal, containing only the logo and the cart icon.
-   **Account Hub**: The account page serves as a central hub for both guest and logged-in users, providing access to account details, content, and utilities.

## Promotions

The promotions system is designed to be flexible and easy to manage.

-   **Admin Interface**: The admin interface for promotions is tabbed and organized into logical sections, making it easy to create and manage promotions.
-   **Fixed-Price Promotions**: The system supports fixed-price promotions with a clear format for specifying product prices.
-   **Visual Guidance**: The admin interface provides contextual help, examples, and status indicators to guide the user.

## Testing

A comprehensive set of tests is available to ensure the quality of the reorder feature.

-   **Test Scenarios**: A variety of test scenarios are available to cover different use cases, including price changes, product unavailability, and cart merging.
-   **Test Commands**: A cheatsheet of test commands is available for easy execution of the tests.

## Supabase Image Storage

Product images are stored in Supabase Storage, which provides a scalable and efficient solution for managing images.

-   **Setup**: A setup guide is available to help you configure Supabase Storage for your project.
-   **Migration**: A migration guide is available to help you migrate your existing product images to Supabase Storage.
-   **Image Processing**: Image processing has been removed from the Vercel functions to avoid bundle size issues. The recommended solution is to use an external worker service for image processing.

## Visual Guides

Visual guides are available to provide a clear reference for the mobile navigation and promotions system.

-   **Mobile Navigation**: A visual reference for the mobile navigation structure, including the top bar, bottom navigation, and account hub.
-   **Promotions**: A visual guide for the promotions system, including the admin dashboard and the public promotions page.
-   **Mobile Topbar**: A visual guide for the mobile topbar, including the home page flow and the floating cart button.
