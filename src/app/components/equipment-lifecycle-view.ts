import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { CrmsService } from '../services/crms';
import { EquipmentAsset } from '../models/crms.models';

@Component({
  selector: 'app-equipment-lifecycle-view',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div class="space-y-6">
      <!-- Page Header: Task-First Screen with Clear Primary Purpose -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
        <div>
          <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
            Equipment inventory &amp; loans
          </h1>
          <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
            Manage device loans, lab tool availability, and RFID check-in/out workflows.
          </p>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            (click)="checkoutDrawerOpen.set(true)"
            class="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs"
          >
            <mat-icon class="!w-4 !h-4 !text-[18px]">qr_code_scanner</mat-icon>
            <span>Issue equipment</span>
          </button>
        </div>
      </div>

      <!-- Always-Visible Inline Search & Category Filter Toolbar -->
      <div class="p-4 rounded-[10px] bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] space-y-3">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="relative w-full lg:w-72 shrink-0">
            <label for="eq-search" class="sr-only">Search equipment</label>
            <mat-icon class="!w-4 !h-4 !text-[18px] text-[#4B5A52] dark:text-[#A3B3A9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</mat-icon>
            <input
              id="eq-search"
              type="search"
              placeholder="Search tag, serial, name, or holder..."
              [value]="searchQuery()"
              (input)="onSearchInput($event)"
              class="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 py-2 text-base sm:text-sm rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
            />
          </div>

          <div class="flex flex-wrap items-center gap-1.5 flex-1">
            @for (cat of categories; track cat) {
              <button
                type="button"
                (click)="selectCategory(cat)"
                class="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 text-xs rounded-lg border transition-colors"
                [class]="
                  selectedCategory() === cat
                    ? 'bg-[#E8F3EC] text-[#1B7F4B] border-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] dark:border-[#34D399] font-semibold'
                    : 'bg-white dark:bg-[#19221D] text-[#4B5A52] dark:text-[#A3B3A9] border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]'
                "
              >
                {{ cat === 'ALL' ? 'All categories' : cat }}
              </button>
            }

            @if (selectedCategory() !== 'ALL' || searchQuery()) {
              <button
                type="button"
                (click)="resetFilters()"
                class="min-h-[40px] sm:min-h-[34px] px-2.5 py-1 text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] underline"
              >
                Clear
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Clean 4-Column Table (Item, Status, When, Action) -->
      <div class="bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] overflow-hidden">
        @if (sortedEquipment().length === 0) {
          <!-- Friendly Empty State -->
          <div class="p-12 text-center space-y-2.5">
            <p class="text-base font-semibold text-[#14201A] dark:text-[#EDF3EE]">
              No equipment found
            </p>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9]">
              Try searching with another keyword or selecting a different category.
            </p>
            <button
              type="button"
              (click)="resetFilters()"
              class="mt-2 min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
            >
              Reset filters
            </button>
          </div>
        } @else {
          <!-- Desktop Table -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                <tr>
                  <!-- Col 1: Item -->
                  <th class="py-3.5 px-4 font-semibold">Equipment item</th>
                  <!-- Col 2: Status -->
                  <th class="py-3.5 px-4 font-semibold">Stock status</th>
                  <!-- Col 3: When -->
                  <th class="py-3.5 px-4 font-semibold">Warranty &amp; replacement</th>
                  <!-- Col 4: Action -->
                  <th class="py-3.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                @for (item of sortedEquipment(); track item.id) {
                  <tr
                    tabindex="0"
                    (click)="selectedAssetDetails.set(item)"
                    (keydown.enter)="selectedAssetDetails.set(item)"
                    (keydown.space)="$event.preventDefault(); selectedAssetDetails.set(item)"
                    class="min-h-[64px] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors cursor-pointer"
                  >
                    <!-- Col 1: Item -->
                    <td class="py-3.5 px-4 align-middle">
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#34D399]">{{ item.assetTag }}</span>
                        <span class="font-semibold text-[#14201A] dark:text-[#EDF3EE] truncate max-w-[260px]" [title]="item.name">{{ item.name }}</span>
                      </div>
                      <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                        {{ item.category }} · Rule: {{ item.eligibilityRule }}
                        @if (item.currentHolderName) {
                          <span> · Loaned to {{ item.currentHolderName }}</span>
                        }
                      </div>
                    </td>

                    <!-- Col 2: Status (Neutral text with colored icon only) -->
                    <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                      @if (item.availableQty > 0) {
                        <span class="inline-flex items-center gap-1.5 text-sm text-[#14201A] dark:text-[#EDF3EE]">
                          <mat-icon class="!w-4 !h-4 !text-[18px] text-[#1B7F4B]">check_circle</mat-icon>
                          <span><span class="font-mono tabular-nums font-medium">{{ item.availableQty }}</span> of <span class="font-mono tabular-nums">{{ item.totalQty }}</span> available</span>
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1.5 text-sm text-[#14201A] dark:text-[#EDF3EE]">
                          <mat-icon class="!w-4 !h-4 !text-[18px] text-[#B91C1C]">block</mat-icon>
                          <span>All units on loan</span>
                        </span>
                      }
                    </td>

                    <!-- Col 3: When -->
                    <td class="py-3.5 px-4 align-middle text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      <div>Warranty: <span class="font-sans text-[#14201A] dark:text-[#EDF3EE]">{{ crms.formatFriendlyDate(item.warrantyExpiry) }}</span></div>
                      <div class="mt-0.5">Replace: <span class="font-sans">{{ crms.formatFriendlyDate(item.replacementScheduleDate) }}</span></div>
                    </td>

                    <!-- Col 4: Action -->
                    <td class="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                      <div class="inline-flex items-center justify-end gap-2">
                        @if (item.availableQty > 0) {
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); selectForCheckout(item)"
                            class="min-h-[36px] px-3 text-xs font-semibold border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#E8F3EC] dark:hover:bg-[#1C2E24] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center gap-1"
                          >
                            <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">qr_code_scanner</mat-icon>
                            <span>Issue</span>
                          </button>
                        }
                        @if (item.availableQty < item.totalQty) {
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); crms.checkinEquipment(item.id)"
                            class="min-h-[36px] px-3 text-xs font-medium border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center gap-1"
                          >
                            <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">assignment_returned</mat-icon>
                            <span>Return</span>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Mobile Stacked Card List (Zero Horizontal Scroll on Phones & Small Tablets) -->
          <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
            @for (item of sortedEquipment(); track item.id) {
              <div
                role="button"
                tabindex="0"
                (click)="selectedAssetDetails.set(item)"
                (keydown.enter)="selectedAssetDetails.set(item)"
                (keydown.space)="$event.preventDefault(); selectedAssetDetails.set(item)"
                class="p-4 space-y-3 cursor-pointer hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors"
              >
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span class="font-mono font-bold text-xs text-[#1B7F4B] dark:text-[#34D399]">{{ item.assetTag }}</span>
                    <h3 class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] leading-snug mt-0.5">{{ item.name }}</h3>
                    <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                      {{ item.category }} · Rule: {{ item.eligibilityRule }}
                    </p>
                  </div>
                  <!-- Status Indicator -->
                  <div class="shrink-0 text-right">
                    @if (item.availableQty > 0) {
                      <span class="inline-flex items-center gap-1 text-xs text-[#14201A] dark:text-[#EDF3EE]">
                        <mat-icon class="!w-4 !h-4 !text-[16px] text-[#1B7F4B]">check_circle</mat-icon>
                        <span class="font-mono font-semibold tabular-nums">{{ item.availableQty }}/{{ item.totalQty }}</span>
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1 text-xs text-[#14201A] dark:text-[#EDF3EE]">
                        <mat-icon class="!w-4 !h-4 !text-[16px] text-[#B91C1C]">block</mat-icon>
                        <span class="font-medium">On loan</span>
                      </span>
                    }
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 text-xs pt-2.5 border-t border-[#DDE5E0]/70 dark:border-[#29382F]/70 text-[#4B5A52] dark:text-[#A3B3A9]">
                  <div>Warranty: {{ crms.formatFriendlyDate(item.warrantyExpiry) }}</div>
                  <div>Replace: {{ crms.formatFriendlyDate(item.replacementScheduleDate) }}</div>
                </div>

                @if (item.currentHolderName) {
                  <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                    Holder: <span class="font-medium text-[#14201A] dark:text-[#EDF3EE]">{{ item.currentHolderName }}</span>
                  </div>
                }

                <!-- Touch Actions (min 44px height) -->
                <div class="pt-1 flex gap-2">
                  @if (item.availableQty > 0) {
                    <button
                      type="button"
                      (click)="$event.stopPropagation(); selectForCheckout(item)"
                      class="flex-1 min-h-[44px] px-3 text-sm font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center justify-center gap-1.5"
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px]">qr_code_scanner</mat-icon>
                      <span>Issue unit</span>
                    </button>
                  }
                  @if (item.availableQty < item.totalQty) {
                    <button
                      type="button"
                      (click)="$event.stopPropagation(); crms.checkinEquipment(item.id)"
                      class="flex-1 min-h-[44px] px-3 text-sm font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center justify-center gap-1.5"
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px]">assignment_returned</mat-icon>
                      <span>Return unit</span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Slide-Over / Mobile Bottom Sheet: Asset Lifecycle & Details Inspector -->
      @if (selectedAssetDetails(); as asset) {
        @let storageRoom = crms.getRoomById(asset.locationRoomId);
        @let bookValue = crms.getAssetBookValue(asset);
        <div class="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="asset-detail-title">
          <button
            type="button"
            aria-label="Close asset details"
            (click)="selectedAssetDetails.set(null)"
            class="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity w-full h-full cursor-default"
          ></button>

          <div class="fixed inset-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:pl-10 max-w-full flex items-end sm:items-stretch justify-end pointer-events-none">
            <div class="pointer-events-auto w-full sm:w-screen sm:max-w-md max-h-[90vh] sm:max-h-full sm:h-full bg-white dark:bg-[#19221D] border-t sm:border-t-0 sm:border-l border-[#DDE5E0] dark:border-[#29382F] rounded-t-2xl sm:rounded-none shadow-2xl flex flex-col overflow-hidden">
              <!-- Mobile Grab Handle -->
              <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                <div class="w-10 h-1 rounded-full bg-[#CBD5D0] dark:bg-[#3A4A41]"></div>
              </div>

              <!-- Fixed Header -->
              <div class="flex items-start justify-between gap-2 px-5 py-4 border-b border-[#DDE5E0] dark:border-[#29382F] shrink-0">
                <div>
                  <span class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#34D399]">
                    {{ asset.assetTag }}
                  </span>
                  <h2 id="asset-detail-title" class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                    {{ asset.name }}
                  </h2>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                    {{ asset.category }} · {{ asset.condition }} condition
                  </p>
                </div>
                <button
                  type="button"
                  (click)="selectedAssetDetails.set(null)"
                  aria-label="Close asset details"
                  class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#4B5A52] dark:text-[#A3B3A9]"
                >
                  <mat-icon class="!w-5 !h-5 !text-[20px]">close</mat-icon>
                </button>
              </div>

              <!-- Scrollable Body -->
              <div class="flex-1 overflow-y-auto px-5 py-4 space-y-3 text-sm">
                <div class="grid grid-cols-2 gap-3">
                  <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Available stock</span>
                    <div class="font-mono font-bold text-base text-[#14201A] dark:text-[#EDF3EE] tabular-nums">
                      {{ asset.availableQty }} of {{ asset.totalQty }}
                    </div>
                    <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Units ready for checkout</div>
                  </div>

                  <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Current book value</span>
                    <div class="font-mono font-bold text-base text-[#1B7F4B] dark:text-[#34D399] tabular-nums">
                      ₱{{ bookValue | number }}
                    </div>
                    <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      Cost: <span class="font-mono">₱{{ asset.purchaseCostPhp | number }}</span>
                    </div>
                  </div>
                </div>

                <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-2 text-xs">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Serial number</span>
                    <span class="font-mono font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ asset.serialNumber }}</span>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Storage room</span>
                    <span class="font-medium text-[#14201A] dark:text-[#EDF3EE]">
                      @if (storageRoom) {
                        <span class="font-mono">{{ storageRoom.code }}</span> · {{ storageRoom.name }}
                      } @else {
                        {{ asset.locationRoomId }}
                      }
                    </span>
                  </div>
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Eligibility rule</span>
                    <span class="font-medium text-[#14201A] dark:text-[#EDF3EE]">{{ asset.eligibilityRule }}</span>
                  </div>
                </div>

                @if (asset.currentHolderName) {
                  <div class="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-700/30 space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Active loan holder</span>
                    <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                      {{ asset.currentHolderName }}
                      @if (asset.currentHolderBadge) {
                        <span class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9]">({{ asset.currentHolderBadge }})</span>
                      }
                    </div>
                    @if (asset.dueDate) {
                      <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                        Return due: {{ crms.formatFriendlyDate(asset.dueDate) }}
                      </div>
                    }
                  </div>
                }

                <div class="grid grid-cols-2 gap-3">
                  <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Warranty expires</span>
                    <div class="font-medium text-[#14201A] dark:text-[#EDF3EE]">
                      {{ crms.formatFriendlyDate(asset.warrantyExpiry) }}
                    </div>
                  </div>

                  <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Scheduled replacement</span>
                    <div class="font-medium text-[#14201A] dark:text-[#EDF3EE]">
                      {{ crms.formatFriendlyDate(asset.replacementScheduleDate) }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Sticky Footer -->
              <div class="px-5 py-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-end gap-2 bg-white dark:bg-[#19221D] shrink-0">
                @if (asset.availableQty < asset.totalQty) {
                  <button
                    type="button"
                    (click)="crms.checkinEquipment(asset.id); selectedAssetDetails.set(null)"
                    class="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
                  >
                    Return unit
                  </button>
                }
                @if (asset.availableQty > 0) {
                  <button
                    type="button"
                    (click)="selectForCheckout(asset); selectedAssetDetails.set(null)"
                    class="flex-1 sm:flex-none min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white transition-colors"
                  >
                    Issue unit
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="selectedAssetDetails.set(null)"
                    class="w-full sm:w-auto min-h-[44px] px-5 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
                  >
                    Close
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Slide-Over / Mobile Bottom Sheet: Issue Equipment / Check-out Terminal -->
      @if (checkoutDrawerOpen()) {
        <div class="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="eq-drawer-title">
          <button
            type="button"
            aria-label="Close drawer"
            (click)="checkoutDrawerOpen.set(false)"
            class="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity w-full h-full cursor-default"
          ></button>

          <div class="fixed inset-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:pl-10 max-w-full flex items-end sm:items-stretch justify-end pointer-events-none">
            <div class="pointer-events-auto w-full sm:w-screen sm:max-w-md max-h-[90vh] sm:max-h-full sm:h-full bg-white dark:bg-[#19221D] border-t sm:border-t-0 sm:border-l border-[#DDE5E0] dark:border-[#29382F] rounded-t-2xl sm:rounded-none shadow-2xl flex flex-col overflow-hidden">
              <!-- Mobile Grab Handle -->
              <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                <div class="w-10 h-1 rounded-full bg-[#CBD5D0] dark:bg-[#3A4A41]"></div>
              </div>

              <!-- Fixed Header -->
              <div class="flex items-start justify-between gap-2 px-5 py-4 border-b border-[#DDE5E0] dark:border-[#29382F] shrink-0">
                <div>
                  <h2 id="eq-drawer-title" class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Issue campus equipment
                  </h2>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                    Verify student clearance and issue hardware.
                  </p>
                </div>
                <button
                  type="button"
                  (click)="checkoutDrawerOpen.set(false)"
                  aria-label="Close drawer"
                  class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#4B5A52] dark:text-[#A3B3A9]"
                >
                  <mat-icon class="!w-5 !h-5 !text-[20px]">close</mat-icon>
                </button>
              </div>

              <!-- Scrollable Form Body -->
              <div class="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                @if (checkoutError()) {
                  <div role="alert" class="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-700/40 text-xs text-red-900 dark:text-red-200">
                    {{ checkoutError() }}
                  </div>
                }

                <form id="eq-checkout-form" [formGroup]="checkoutForm" (ngSubmit)="submitCheckout()" class="space-y-4 text-sm">
                  <div>
                    <label for="eq-asset-sel" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Asset to issue <span class="text-red-700">*</span>
                    </label>
                    <select
                      id="eq-asset-sel"
                      formControlName="assetId"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      @for (eq of crms.equipment(); track eq.id) {
                        <option [value]="eq.id">
                          {{ eq.assetTag }} · {{ eq.name }} ({{ eq.availableQty }} available)
                        </option>
                      }
                    </select>
                  </div>

                  <div>
                    <span class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Tap student badge sample
                    </span>
                    <div class="flex flex-wrap gap-2">
                      @for (stu of crms.students(); track stu.id) {
                        <button
                          type="button"
                          (click)="prefillBorrower(stu.rfidUid, stu.name)"
                          class="min-h-[38px] px-3 py-1.5 text-xs font-mono rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center"
                        >
                          {{ stu.name.split(' ')[0] }} ({{ stu.rfidUid }})
                        </button>
                      }
                    </div>
                  </div>

                  <div>
                    <label for="eq-badge-input" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Badge ID <span class="text-red-700">*</span>
                    </label>
                    <input
                      id="eq-badge-input"
                      type="text"
                      formControlName="borrowerBadgeId"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (checkoutForm.controls.borrowerBadgeId.invalid && checkoutForm.controls.borrowerBadgeId.touched) {
                      <p class="text-xs text-red-700 dark:text-red-400 mt-1">Enter a valid RFID badge ID.</p>
                    }
                  </div>

                  <div>
                    <label for="eq-borrower-name" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Borrower name <span class="text-red-700">*</span>
                    </label>
                    <input
                      id="eq-borrower-name"
                      type="text"
                      formControlName="borrowerName"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (checkoutForm.controls.borrowerName.invalid && checkoutForm.controls.borrowerName.touched) {
                      <p class="text-xs text-red-700 dark:text-red-400 mt-1">Borrower name is required.</p>
                    }
                  </div>

                  <div>
                    <label for="eq-due-date" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Return due date <span class="text-red-700">*</span>
                    </label>
                    <input
                      id="eq-due-date"
                      type="date"
                      formControlName="expectedReturnDate"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (checkoutForm.controls.expectedReturnDate.invalid && checkoutForm.controls.expectedReturnDate.touched) {
                      <p class="text-xs text-red-700 dark:text-red-400 mt-1">Select a return due date.</p>
                    }
                  </div>
                </form>
              </div>

              <!-- Sticky Footer -->
              <div class="px-5 py-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-end gap-2 bg-white dark:bg-[#19221D] shrink-0">
                <button
                  type="button"
                  (click)="checkoutDrawerOpen.set(false)"
                  class="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="eq-checkout-form"
                  class="flex-1 sm:flex-none min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white transition-colors"
                >
                  Issue unit
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class EquipmentLifecycleView {
  readonly crms = inject(CrmsService);
  private readonly fb = inject(FormBuilder);

  readonly checkoutDrawerOpen = signal<boolean>(false);
  readonly selectedAssetDetails = signal<EquipmentAsset | null>(null);

  readonly categories = ['ALL', 'Laptops', 'Lab Tools', 'AV Gear', 'Sports Gear', 'Consumables'];
  readonly selectedCategory = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly checkoutError = signal<string>('');

  readonly checkoutForm = this.fb.nonNullable.group({
    assetId: ['EQ-101', Validators.required],
    borrowerBadgeId: ['RFID-9921-STU', Validators.required],
    borrowerName: ['Ma. Theresa Macaraeg', Validators.required],
    purpose: ['Coursework & Capstone Project', Validators.required],
    expectedReturnDate: ['2026-11-08', Validators.required],
  });

  readonly sortedEquipment = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.crms.equipment().filter((e) => {
      if (cat !== 'ALL' && e.category !== cat) return false;
      if (!q) return true;
      return (
        e.assetTag.toLowerCase().includes(q) ||
        e.serialNumber.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.currentHolderName || '').toLowerCase().includes(q)
      );
    });
  });

  constructor() {
    effect(() => {
      const focusId = this.crms.focusedEquipmentId();
      if (!focusId) return;
      const target = this.crms.equipment().find((e) => e.id === focusId);
      if (target) {
        this.selectedAssetDetails.set(target);
      }
      this.crms.focusedEquipmentId.set(null);
    });
  }

  onEscape(): void {
    this.selectedAssetDetails.set(null);
    this.checkoutDrawerOpen.set(false);
  }

  selectCategory(cat: string): void {
    this.selectedCategory.set(cat);
  }

  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('ALL');
  }

  selectForCheckout(asset: EquipmentAsset): void {
    this.checkoutForm.patchValue({ assetId: asset.id });
    this.checkoutDrawerOpen.set(true);
  }

  prefillBorrower(rfid: string, name: string): void {
    this.checkoutForm.patchValue({
      borrowerBadgeId: rfid,
      borrowerName: name,
    });
  }

  submitCheckout(): void {
    this.checkoutError.set('');
    this.checkoutForm.markAllAsTouched();
    if (this.checkoutForm.invalid) {
      this.checkoutError.set('Complete all required borrower and return date fields.');
      return;
    }
    const raw = this.checkoutForm.getRawValue();
    const res = this.crms.checkoutEquipment(
      raw.assetId,
      raw.borrowerBadgeId,
      raw.borrowerName,
      raw.expectedReturnDate
    );
    if (!res.ok) {
      this.checkoutError.set(res.message);
    } else {
      this.checkoutDrawerOpen.set(false);
      this.crms.pushToast('Equipment issued', `Issued unit to ${raw.borrowerName}.`, 'success');
    }
  }
}
