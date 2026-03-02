# Features

This document provides an overview of the key features of the E-Commerce Website.

## SEO-Friendly Product URLs

Product links are designed to be SEO-friendly and readable for users.

-   **Format**: `/[item_number]/[sanitized_description]`
-   **Example**: `/products/12345/beans-mung-peeled-split-55-lb`

The `item_number` is the functional identifier, while the description part enhances SEO. The system is fully backward compatible, so old URLs without the description still work.

## Promotional Pricing

The website supports fixed-price promotions, which are displayed on the catalog and product pages.

-   **Caching**: A cached promotion lookup system is used to efficiently determine which products have active promotions without impacting page load performance.
-   **Display**: Discounted prices are shown in red with the original price struck through.
-   **Invalidation**: The cache is automatically invalidated when an administrator creates, updates, or deletes a promotion.

## Reorder from Previous Orders

B2B customers can quickly reorder items from their previous orders.

-   **Two-Step Flow**:
    1.  **Preview**: A read-only validation preview is generated.
    2.  **Commit**: The accepted items are added to the cart.
-   **Validation**: The system handles price changes, product availability, and cart merging.
-   **Cart Modes**:
    -   **Merge**: Adds items to the existing cart.
    -   **Replace**: Clears the cart before adding the new items.

## Admin Product Management

A comprehensive admin interface is available for managing products.

-   **Location**: `/admin/dashboard/products`
-   **Features**:
    -   Product listing with search and pagination.
    -   Editing of all product fields.
    -   Manual creation of new products.
    -   Deletion of products with password confirmation.
-   **Security**: All product modifications require password verification.

## Content Editor

An admin content editor system allows for managing i18n overrides.

-   **Location**: `/dashboard/content`
-   **Features**:
    -   Tabbed interface for English, French, and Chinese locales.
    -   Management of trust chip visibility.
    -   A fixed allowlist of editable keys.
    -   A confirmation modal with a change summary before saving.
-   **Caching**: The system uses caching with revalidation to ensure that changes are reflected on the live site immediately.

## Account Management & Password Reset

Users can manage their account settings and reset their password.

-   **Account Page**:
    -   View account details and customer information.
    -   Change email address (requires password).
    -   Change password (requires current password).
-   **Password Reset**:
    -   A secure token is generated and sent to the user's email.
    -   The token is valid for one hour and can be used only once.
    -   The user is automatically logged in after a successful password reset.
-   **Security**: The process includes rate limiting, secure token handling, and email enumeration prevention.
