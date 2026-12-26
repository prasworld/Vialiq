import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TranslatePipe } from '@vialiq/utilities';

@Component({
  selector: 'vi-products',
  standalone: true,
  imports: [TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="products-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'SUPER_ADMIN.PRODUCTS.TITLE' | translate }}</h1>
          <p class="page-subtitle">{{ 'SUPER_ADMIN.PRODUCTS.SUBTITLE' | translate }}</p>
        </div>
      </div>

      <div class="products-grid">
        <vi-card>
          <div class="product-item">
            <div class="product-header">
              <div class="product-icon-wrap edc-icon">
                <vi-icon name="box" style="--vi-icon-size: 20px"></vi-icon>
              </div>
              <div>
                <h3 class="product-name">{{ 'SUPER_ADMIN.PRODUCTS.EDC_NAME' | translate }}</h3>
                <code class="product-code">vialiq.edc</code>
              </div>
            </div>
            <p class="product-desc">{{ 'SUPER_ADMIN.PRODUCTS.EDC_DESC' | translate }}</p>
            <div class="product-footer">
              <vi-tag variant="success" size="sm">{{ 'SUPER_ADMIN.PRODUCTS.CORE_MODULE' | translate }}</vi-tag>
              <vi-badge variant="info" dot>{{ 'SUPER_ADMIN.PRODUCTS.STATUS_ENABLED' | translate }}</vi-badge>
            </div>
          </div>
        </vi-card>

        <vi-card>
          <div class="product-item">
            <div class="product-header">
              <div class="product-icon-wrap ctms-icon">
                <vi-icon name="users" style="--vi-icon-size: 20px"></vi-icon>
              </div>
              <div>
                <h3 class="product-name">{{ 'SUPER_ADMIN.PRODUCTS.CTMS_NAME' | translate }}</h3>
                <code class="product-code">vialiq.ctms</code>
              </div>
            </div>
            <p class="product-desc">{{ 'SUPER_ADMIN.PRODUCTS.CTMS_DESC' | translate }}</p>
            <div class="product-footer">
              <vi-tag variant="secondary" size="sm">{{ 'SUPER_ADMIN.PRODUCTS.EXTENSION' | translate }}</vi-tag>
              <vi-badge variant="neutral">{{ 'SUPER_ADMIN.PRODUCTS.STATUS_AVAILABLE' | translate }}</vi-badge>
            </div>
          </div>
        </vi-card>

        <vi-card>
          <div class="product-item">
            <div class="product-header">
              <div class="product-icon-wrap etmf-icon">
                <vi-icon name="clock" style="--vi-icon-size: 20px"></vi-icon>
              </div>
              <div>
                <h3 class="product-name">{{ 'SUPER_ADMIN.PRODUCTS.ETMF_NAME' | translate }}</h3>
                <code class="product-code">vialiq.etmf</code>
              </div>
            </div>
            <p class="product-desc">{{ 'SUPER_ADMIN.PRODUCTS.ETMF_DESC' | translate }}</p>
            <div class="product-footer">
              <vi-tag variant="secondary" size="sm">{{ 'SUPER_ADMIN.PRODUCTS.EXTENSION' | translate }}</vi-tag>
              <vi-badge variant="neutral">{{ 'SUPER_ADMIN.PRODUCTS.STATUS_AVAILABLE' | translate }}</vi-badge>
            </div>
          </div>
        </vi-card>

        <vi-card>
          <div class="product-item">
            <div class="product-header">
              <div class="product-icon-wrap rtsm-icon">
                <vi-icon name="building" style="--vi-icon-size: 20px"></vi-icon>
              </div>
              <div>
                <h3 class="product-name">{{ 'SUPER_ADMIN.PRODUCTS.RTSM_NAME' | translate }}</h3>
                <code class="product-code">vialiq.rtsm</code>
              </div>
            </div>
            <p class="product-desc">{{ 'SUPER_ADMIN.PRODUCTS.RTSM_DESC' | translate }}</p>
            <div class="product-footer">
              <vi-tag variant="secondary" size="sm">{{ 'SUPER_ADMIN.PRODUCTS.EXTENSION' | translate }}</vi-tag>
              <vi-badge variant="neutral">{{ 'SUPER_ADMIN.PRODUCTS.STATUS_AVAILABLE' | translate }}</vi-badge>
            </div>
          </div>
        </vi-card>
      </div>
    </div>
  `,
  styles: [`
    @use '@vialiq/flux-ui/styles/variables' as tokens;

    .products-page {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .page-title {
      font-size: 1.5rem;
      font-weight: 700;
      color: tokens.$color-foreground;
      margin: 0;
      letter-spacing: -0.02em;
    }
    .page-subtitle {
      font-size: 0.875rem;
      color: tokens.$text-tertiary;
      margin: 0.25rem 0 0 0;
    }
    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.25rem;
    }
    .product-item {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
      height: 100%;
      background: tokens.$color-background;
    }
    .product-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .product-icon-wrap {
      width: 36px;
      height: 36px;
      border-radius: tokens.$border-radius-md;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.edc-icon {
        background: tokens.$bg-info;
        color: tokens.$color-primary;
      }
      &.ctms-icon {
        background: tokens.$bg-success;
        color: tokens.$color-success;
      }
      &.etmf-icon {
        background: tokens.$color-purple-100;
        color: tokens.$color-purple-500;
      }
      &.rtsm-icon {
        background: tokens.$bg-warning;
        color: tokens.$color-warning;
      }
    }
    .product-name {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 700;
      color: tokens.$color-foreground;
    }
    .product-code {
      font-size: 0.75rem;
      color: tokens.$text-tertiary;
      font-family: monospace;
    }
    .product-desc {
      margin: 0;
      font-size: 0.8125rem;
      color: tokens.$text-tertiary;
      line-height: 1.5;
      flex: 1;
    }
    .product-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 0.75rem;
      border-top: 1px solid tokens.$color-border;
    }
  `],
})
export class ProductsComponent {}
