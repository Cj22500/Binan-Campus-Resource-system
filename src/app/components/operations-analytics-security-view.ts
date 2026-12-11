import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { CrmsService } from '../services/crms';
import { BookingRecord, EcosystemIntegration } from '../models/crms.models';

@Component({
  selector: 'app-operations-analytics-security-view',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'selectedBookingDetails.set(null)',
  },
  template: `
    @switch (crms.activeModule()) {
      <!-- ============================================== -->
      <!-- 1. BOOKINGS (Operations & Approvals)           -->
      <!-- ============================================== -->
      @case ('operations') {
        <div class="space-y-6">
          <!-- Page Header -->
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
            <div>
              <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
                Bookings &amp; approvals
              </h1>
              <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                Review room reservations, manage facility work orders, and track department usage costs.
              </p>
            </div>

            @if (crms.activeRole() !== 'Student') {
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  (click)="crms.batchAutoApproveEligible()"
                  class="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-[#FFFFFF] dark:bg-[#19221D] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <mat-icon class="!w-4 !h-4 !text-[18px] text-[#1B7F4B]">done_all</mat-icon>
                  <span>Approve all eligible ({{ crms.pendingApprovalsCount() }})</span>
                </button>
              </div>
            }
          </div>

          <!-- Always-Visible Status Tabs & Inline Search -->
          <div class="p-4 rounded-[10px] bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] space-y-3.5">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <!-- One-click Segmented Status Tabs -->
              <div class="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EEF2EF] dark:bg-[#212C25] border border-[#DDE5E0] dark:border-[#29382F] text-sm sm:text-xs">
                <button
                  type="button"
                  (click)="statusFilter.set('ALL')"
                  [class]="
                    statusFilter() === 'ALL'
                      ? 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-semibold bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] shadow-2xs transition-colors'
                      : 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] transition-colors'
                  "
                >
                  All <span class="font-mono tabular-nums opacity-75 ml-0.5">{{ crms.bookings().length }}</span>
                </button>
                <button
                  type="button"
                  (click)="statusFilter.set('Pending Approval')"
                  [class]="
                    statusFilter() === 'Pending Approval'
                      ? 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-semibold bg-white dark:bg-[#19221D] text-[#B45309] dark:text-amber-300 shadow-2xs transition-colors'
                      : 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] transition-colors'
                  "
                >
                  Pending <span class="font-mono tabular-nums opacity-75 ml-0.5">{{ crms.pendingApprovalsCount() }}</span>
                </button>
                <button
                  type="button"
                  (click)="statusFilter.set('Approved')"
                  [class]="
                    statusFilter() === 'Approved'
                      ? 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-semibold bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] shadow-2xs transition-colors'
                      : 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] transition-colors'
                  "
                >
                  Approved <span class="font-mono tabular-nums opacity-75 ml-0.5">{{ approvedBookingsCount() }}</span>
                </button>
                <button
                  type="button"
                  (click)="statusFilter.set('Rejected')"
                  [class]="
                    statusFilter() === 'Rejected'
                      ? 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-semibold bg-white dark:bg-[#19221D] text-red-700 dark:text-red-400 shadow-2xs transition-colors'
                      : 'min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-md font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] transition-colors'
                  "
                >
                  Rejected <span class="font-mono tabular-nums opacity-75 ml-0.5">{{ rejectedBookingsCount() }}</span>
                </button>
              </div>

              <!-- Inline Search Input -->
              <div class="flex items-center gap-2 flex-1 lg:max-w-sm">
                <div class="relative flex-1">
                  <label for="booking-search" class="sr-only">Search bookings</label>
                  <mat-icon class="!w-4 !h-4 !text-[18px] text-[#4B5A52] dark:text-[#A3B3A9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</mat-icon>
                  <input
                    id="booking-search"
                    type="search"
                    [value]="bookingSearch()"
                    (input)="onBookingSearchInput($event)"
                    placeholder="Search title, room, requester..."
                    class="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 py-2 text-base sm:text-sm rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                  />
                </div>
                @if (statusFilter() !== 'ALL' || bookingSearch().trim().length > 0) {
                  <button
                    type="button"
                    (click)="resetBookingFilters()"
                    class="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] shrink-0"
                  >
                    Clear
                  </button>
                }
              </div>
            </div>
          </div>

          <!-- Clean 4-Column Table (Request, Status, When, Action) -->
          <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] overflow-hidden">
            @if (filteredBookings().length === 0) {
              <div class="p-12 text-center space-y-2.5">
                <p class="text-base font-semibold text-[#14201A] dark:text-[#EDF3EE]">No reservations match this filter</p>
                <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9]">Clear the search or status filter to see all bookings.</p>
                <button
                  type="button"
                  (click)="resetBookingFilters()"
                  class="mt-2 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-sm font-medium text-[#14201A] dark:text-[#EDF3EE]"
                >
                  Show all bookings
                </button>
              </div>
            } @else {
              <!-- Desktop 4-Column Table -->
              <div class="hidden md:block overflow-x-auto">
                <table class="w-full text-left border-collapse text-sm">
                  <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                    <tr>
                      <th class="py-3.5 px-4 font-semibold">Reservation &amp; purpose</th>
                      <th class="py-3.5 px-4 font-semibold">Status</th>
                      <th class="py-3.5 px-4 font-semibold">Date &amp; room</th>
                      <th class="py-3.5 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                    @for (b of filteredBookings(); track b.id) {
                      @let pendingConflict = getPendingBookingConflict(b);
                      <tr
                        tabindex="0"
                        (click)="selectedBookingDetails.set(b)"
                        (keydown.enter)="selectedBookingDetails.set(b)"
                        (keydown.space)="$event.preventDefault(); selectedBookingDetails.set(b)"
                        class="min-h-[64px] hover:bg-[#EDF3EE]/60 dark:hover:bg-[#212C25]/60 transition-colors cursor-pointer focus:outline-none focus:bg-[#EDF3EE]/80 dark:focus:bg-[#212C25]/80"
                      >
                        <!-- Col 1: Request -->
                        <td class="py-3.5 px-4 align-middle">
                          <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE] line-clamp-2 max-w-[300px]" [title]="b.title">
                            {{ b.title }}
                          </div>
                          <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                            {{ b.requesterName }} · <span class="font-mono tabular-nums">₱{{ b.costPhp | number }}</span>
                          </div>
                        </td>

                        <!-- Col 2: Status (Sentence case in sans font) -->
                        <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                          <span class="inline-flex items-center gap-1.5 text-sm font-sans text-[#14201A] dark:text-[#EDF3EE]">
                            <mat-icon
                              class="!w-4 !h-4 !text-[18px]"
                              [class.text-[#1B7F4B]]="b.status === 'Approved'"
                              [class.text-[#B45309]]="b.status === 'Pending Approval'"
                              [class.text-[#B91C1C]]="b.status === 'Rejected'"
                            >
                              {{ b.status === 'Approved' ? 'check_circle' : b.status === 'Rejected' ? 'cancel' : 'schedule' }}
                            </mat-icon>
                            <span>{{ crms.formatSentenceCase(b.status) }}</span>
                          </span>
                        </td>

                        <!-- Col 3: When (Friendly 12-hour date and time + conflict notice if impacted) -->
                        <td class="py-3.5 px-4 align-middle">
                          <div class="font-sans text-[#14201A] dark:text-[#EDF3EE]">
                            {{ crms.formatDateTime12Hour(b.date, b.startTime + '-' + b.endTime) }}
                          </div>
                          <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                            {{ b.targetName }}
                          </div>
                          @if (pendingConflict) {
                            <div class="inline-flex items-center gap-1 text-xs text-[#B45309] dark:text-amber-300 mt-1 font-medium">
                              <mat-icon class="!w-3.5 !h-3.5 !text-[14px] shrink-0">warning_amber</mat-icon>
                              <span class="line-clamp-1" [title]="pendingConflict">{{ pendingConflict }}</span>
                            </div>
                          }
                        </td>

                        <!-- Col 4: Action (Approve and Reject only on pending rows) -->
                        <td class="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                          <div class="inline-flex items-center justify-end gap-2">
                            @if (b.status === 'Pending Approval' && crms.activeRole() !== 'Student') {
                              <button
                                type="button"
                                (click)="crms.updateBookingStatus(b.id, 'Approved'); $event.stopPropagation()"
                                class="min-h-[36px] px-3 text-xs font-semibold border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center gap-1"
                              >
                                <mat-icon class="!w-3.5 !h-3.5 !text-[14px] text-[#1B7F4B]">check</mat-icon>
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                (click)="confirmRejectBooking(b); $event.stopPropagation()"
                                class="min-h-[36px] px-2.5 text-xs font-medium text-red-700 dark:text-red-400 hover:underline inline-flex items-center gap-0.5"
                              >
                                <span>Reject</span>
                              </button>
                            }
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Mobile Stacked Card List -->
              <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                @for (b of filteredBookings(); track b.id) {
                  @let pendingConflict = getPendingBookingConflict(b);
                  <div
                    role="button"
                    tabindex="0"
                    (click)="selectedBookingDetails.set(b)"
                    (keydown.enter)="selectedBookingDetails.set(b)"
                    (keydown.space)="$event.preventDefault(); selectedBookingDetails.set(b)"
                    class="p-4 space-y-3 cursor-pointer hover:bg-[#EDF3EE]/40 dark:hover:bg-[#212C25]/40 transition-colors"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <h3 class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] leading-snug line-clamp-2" [title]="b.title">{{ b.title }}</h3>
                        <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                          {{ b.requesterName }} · <span class="font-mono tabular-nums">₱{{ b.costPhp | number }}</span>
                        </p>
                      </div>
                      <span class="inline-flex items-center gap-1 text-xs shrink-0 font-sans text-[#14201A] dark:text-[#EDF3EE]">
                        <mat-icon
                          class="!w-4 !h-4 !text-[16px]"
                          [class.text-[#1B7F4B]]="b.status === 'Approved'"
                          [class.text-[#B45309]]="b.status === 'Pending Approval'"
                          [class.text-[#B91C1C]]="b.status === 'Rejected'"
                        >
                          {{ b.status === 'Approved' ? 'check_circle' : b.status === 'Rejected' ? 'cancel' : 'schedule' }}
                        </mat-icon>
                        <span class="font-medium">{{ crms.formatSentenceCase(b.status) }}</span>
                      </span>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs pt-2.5 border-t border-[#DDE5E0]/60 dark:border-[#29382F]/60">
                      <div class="font-sans text-[#4B5A52] dark:text-[#A3B3A9]">
                        {{ crms.formatDateTime12Hour(b.date, b.startTime + '-' + b.endTime) }}
                      </div>
                      <div class="font-medium text-[#14201A] dark:text-[#EDF3EE]">
                        {{ b.targetName }}
                      </div>
                    </div>

                    @if (pendingConflict) {
                      <div class="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-700/30 text-xs text-[#B45309] dark:text-amber-300 flex items-start gap-1.5">
                        <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">warning_amber</mat-icon>
                        <span>{{ pendingConflict }}</span>
                      </div>
                    }

                    @if (b.status === 'Pending Approval' && crms.activeRole() !== 'Student') {
                      <div class="pt-1 flex gap-2">
                        <button
                          type="button"
                          (click)="crms.updateBookingStatus(b.id, 'Approved'); $event.stopPropagation()"
                          class="flex-1 min-h-[44px] px-3 text-sm font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-[#FFFFFF] dark:bg-[#19221D] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center justify-center gap-1.5"
                        >
                          <mat-icon class="!w-4 !h-4 !text-[16px] text-[#1B7F4B]">check</mat-icon>
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          (click)="confirmRejectBooking(b); $event.stopPropagation()"
                          class="min-h-[44px] px-4 text-sm font-medium rounded-lg border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center"
                        >
                          <span>Reject</span>
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>

          <!-- Facility Maintenance Work Orders Section -->
          <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] p-5 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]">
              <div>
                <h2 class="text-base font-bold text-[#14201A] dark:text-[#EDF3EE]">
                  Facility maintenance &amp; repair orders
                </h2>
                <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                  Active repair tickets. Resolving a ticket automatically restores the room to service.
                </p>
              </div>
            </div>

            <div class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg">
              @for (wo of crms.workOrders(); track wo.id) {
                <div
                  class="p-4 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors"
                  [class]="
                    highlightedWorkOrderId() === wo.id
                      ? 'bg-[#EDF5F0] dark:bg-[#192820] ring-1 ring-inset ring-[#1B7F4B]'
                      : ''
                  "
                >
                  <div>
                    <div class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      {{ wo.ticketNo }} · Priority: {{ wo.priority }}
                    </div>
                    <p class="font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5 line-clamp-2" [title]="wo.issueType + ' · ' + wo.targetName">
                      {{ wo.issueType }} · {{ wo.targetName }}
                    </p>
                    <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                      Lead: {{ wo.assignedStaffName }} · Est: <span class="font-mono tabular-nums">₱{{ wo.estimatedCostPhp | number }}</span> · SLA: <span class="font-mono">{{ crms.formatTimestamp12Hour(wo.slaDeadline) }}</span>
                    </p>
                  </div>
                  <div class="flex items-center gap-3 shrink-0">
                    <span
                      class="font-sans font-medium text-xs flex items-center gap-1"
                      [class]="
                        wo.status === 'Resolved'
                          ? 'text-[#1B7F4B] dark:text-emerald-400'
                          : 'text-[#B45309] dark:text-amber-300'
                      "
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px]">
                        {{ wo.status === 'Resolved' ? 'check_circle' : 'build' }}
                      </mat-icon>
                      <span>{{ crms.formatSentenceCase(wo.status) }}</span>
                    </span>
                    @if (wo.status !== 'Resolved' && crms.activeRole() !== 'Student') {
                      <button
                        type="button"
                        (click)="crms.updateWorkOrderStatus(wo.id, 'Resolved')"
                        class="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-semibold border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE]"
                      >
                        Resolve
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Responsive Slide-Over / Mobile Bottom Sheet for Booking Details -->
          @if (selectedBookingDetails(); as b) {
            @let detailConflict = getPendingBookingConflict(b);
            <div class="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="booking-details-title">
              <button
                type="button"
                aria-label="Close reservation details"
                (click)="selectedBookingDetails.set(null)"
                class="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity w-full h-full cursor-default"
              ></button>

              <div class="fixed inset-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:pl-10 max-w-full flex items-end sm:items-stretch justify-end pointer-events-none">
                <div class="pointer-events-auto w-full sm:w-screen sm:max-w-md max-h-[90vh] sm:max-h-full sm:h-full bg-[#FFFFFF] dark:bg-[#19221D] border-t sm:border-t-0 sm:border-l border-[#DDE5E0] dark:border-[#29382F] rounded-t-2xl sm:rounded-none shadow-2xl flex flex-col overflow-hidden">
                  <!-- Mobile Grab Handle -->
                  <div class="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                    <div class="w-10 h-1 rounded-full bg-[#CBD5D0] dark:bg-[#3A4A41]"></div>
                  </div>

                  <!-- Fixed Header -->
                  <div class="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#DDE5E0] dark:border-[#29382F] shrink-0">
                    <div>
                      <span class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#4ade80]">
                        {{ b.id }} · {{ b.bookingSubtype }}
                      </span>
                      <h2 id="booking-details-title" class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                        {{ b.title }}
                      </h2>
                    </div>
                    <button
                      type="button"
                      (click)="selectedBookingDetails.set(null)"
                      aria-label="Close details"
                      class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#4B5A52] dark:text-[#A3B3A9]"
                    >
                      <mat-icon class="!w-5 !h-5 !text-[20px]">close</mat-icon>
                    </button>
                  </div>

                  <!-- Scrollable Body -->
                  <div class="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                    @if (detailConflict) {
                      <div role="alert" class="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-700/40 text-xs text-[#B45309] dark:text-amber-300 flex items-start gap-2">
                        <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">warning_amber</mat-icon>
                        <span>{{ detailConflict }}</span>
                      </div>
                    }

                    <div class="space-y-3 text-sm">
                      <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                        <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Requester &amp; department</span>
                        <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                          {{ b.requesterName }} ({{ b.requesterRole }})
                        </div>
                        <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">{{ b.department }}</div>
                      </div>

                      <div class="grid grid-cols-2 gap-3">
                        <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                          <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Schedule</span>
                          <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ crms.formatFriendlyDate(b.date) }}</div>
                          <div class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                            {{ crms.formatTimeRange12Hour(b.startTime + '-' + b.endTime) }} ({{ crms.formatDurationLabel(b.startTime, b.endTime) }})
                          </div>
                        </div>
                        <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                          <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Target venue &amp; cost</span>
                          <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ b.targetName }}</div>
                          <div class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9] tabular-nums">
                            {{ b.attendees }} attendees · ₱{{ b.costPhp | number }}
                          </div>
                        </div>
                      </div>

                      @if (b.requiredEquipment.length > 0) {
                        <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                          <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Requested equipment</span>
                          <div class="text-[#14201A] dark:text-[#EDF3EE]">{{ b.requiredEquipment.join(', ') }}</div>
                        </div>
                      }

                      @if (b.notes) {
                        <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                          <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Notes</span>
                          <div class="text-[#14201A] dark:text-[#EDF3EE]">{{ b.notes }}</div>
                        </div>
                      }

                      <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-between">
                        <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Current status</span>
                        <span class="inline-flex items-center gap-1.5 font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                          <mat-icon
                            class="!w-4 !h-4 !text-[18px]"
                            [class.text-[#1B7F4B]]="b.status === 'Approved'"
                            [class.text-[#B45309]]="b.status === 'Pending Approval'"
                            [class.text-[#B91C1C]]="b.status === 'Rejected'"
                          >
                            {{ b.status === 'Approved' ? 'check_circle' : b.status === 'Rejected' ? 'cancel' : 'schedule' }}
                          </mat-icon>
                          <span>{{ crms.formatSentenceCase(b.status) }}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Sticky Footer -->
                  <div class="px-5 py-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-end gap-2 bg-[#FFFFFF] dark:bg-[#19221D] shrink-0">
                    @if (b.status === 'Pending Approval' && crms.activeRole() !== 'Student') {
                      <button
                        type="button"
                        (click)="confirmRejectBooking(b); selectedBookingDetails.set(null)"
                        class="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        (click)="crms.updateBookingStatus(b.id, 'Approved'); selectedBookingDetails.set(null)"
                        class="flex-1 sm:flex-none min-h-[44px] px-5 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white transition-colors"
                      >
                        Approve reservation
                      </button>
                    } @else {
                      <button
                        type="button"
                        (click)="selectedBookingDetails.set(null)"
                        class="w-full sm:w-auto min-h-[44px] px-5 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE]"
                      >
                        Close
                      </button>
                    }
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- ============================================== -->
      <!-- 2. REPORTS (Analytics & Space Utilization)    -->
      <!-- ============================================== -->
      @case ('analytics') {
        <div class="space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
            <div>
              <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
                Reports &amp; analytics
              </h1>
              <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                Space utilization, campus power consumption, and department budget expenditures.
              </p>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              <button
                type="button"
                (click)="exportOccupancyAndMaintenanceCsv()"
                class="min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                title="Export current occupancy analytics and maintenance logs to CSV for department financial reporting"
              >
                <mat-icon class="!w-4 !h-4 !text-[18px]">file_download</mat-icon>
                <span>Export occupancy &amp; maintenance CSV</span>
              </button>
              <button
                type="button"
                (click)="exportReportJson()"
                class="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-[#FFFFFF] dark:bg-[#19221D] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center justify-center gap-1.5 transition-colors"
                title="Export campus state JSON snapshot"
              >
                <mat-icon class="!w-4 !h-4 !text-[18px]">data_object</mat-icon>
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          <!-- Metrics Strip -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="p-4 sm:p-5 rounded-[10px] bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F]">
              <span class="text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9]">Campus utilization</span>
              <div class="text-2xl font-bold font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] mt-1.5">
                {{ crms.campusUtilizationPct() }}%
              </div>
              <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">Average weekly occupancy</p>
            </div>

            <div class="p-4 sm:p-5 rounded-[10px] bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F]">
              <span class="text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9]">Operational rooms</span>
              <div class="text-2xl font-bold font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] mt-1.5">
                {{ operationalRoomsCount() }}
              </div>
              <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                Of {{ crms.rooms().length }} across 4 buildings
              </p>
            </div>

            <div class="p-4 sm:p-5 rounded-[10px] bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F]">
              <span class="text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9]">Total energy load</span>
              <div class="text-2xl font-bold font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] mt-1.5">
                {{ crms.totalEnergyKw() }} kW
              </div>
              <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">Real-time IoT sensors</p>
            </div>

            <div class="p-4 sm:p-5 rounded-[10px] bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F]">
              <span class="text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9]">Term budget disbursed</span>
              <div class="text-2xl font-bold font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] mt-1.5">
                ₱{{ crms.totalBudgetSpent() | number }}
              </div>
              <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">Of ₱{{ crms.totalBudgetAllocated() | number }} total</p>
            </div>
          </div>

          <!-- Departmental Budget Table / Mobile Cards -->
          <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg overflow-hidden">
            <div class="p-3.5 border-b border-[#DDE5E0] dark:border-[#29382F]">
              <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                Department budget ledger
              </h2>
            </div>
            <!-- Desktop Table -->
            <div class="hidden md:block overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-[#4B5A52] dark:text-[#A3B3A9]">
                  <tr>
                    <th class="py-2.5 px-4 font-semibold">Department</th>
                    <th class="py-2.5 px-3 font-semibold text-right">Allocated</th>
                    <th class="py-2.5 px-3 font-semibold text-right">Spent</th>
                    <th class="py-2.5 px-4 font-semibold text-right">Available</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] font-mono tabular-nums">
                  @for (b of crms.budgets(); track b.id) {
                    @let avail = b.allocatedPhp - b.spentPhp - b.encumberedPhp;
                    <tr class="hover:bg-[#EDF3EE]/60 dark:hover:bg-[#212C25]/60">
                      <td class="py-3 px-4 font-sans font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                        {{ b.department }}
                      </td>
                      <td class="py-3 px-3 text-right">₱{{ b.allocatedPhp | number }}</td>
                      <td class="py-3 px-3 text-right">₱{{ b.spentPhp | number }}</td>
                      <td class="py-3 px-4 text-right font-bold text-[#1B7F4B] dark:text-[#4ade80]">₱{{ avail | number }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <!-- Mobile Stacked Cards -->
            <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
              @for (b of crms.budgets(); track b.id) {
                @let avail = b.allocatedPhp - b.spentPhp - b.encumberedPhp;
                <div class="p-3.5 space-y-2 text-xs">
                  <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ b.department }}</div>
                  <div class="grid grid-cols-3 gap-2 font-mono tabular-nums pt-1">
                    <div>
                      <span class="block font-sans text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">Allocated</span>
                      <span>₱{{ b.allocatedPhp | number }}</span>
                    </div>
                    <div>
                      <span class="block font-sans text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">Spent</span>
                      <span>₱{{ b.spentPhp | number }}</span>
                    </div>
                    <div class="text-right">
                      <span class="block font-sans text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">Available</span>
                      <span class="font-bold text-[#1B7F4B] dark:text-[#4ade80]">₱{{ avail | number }}</span>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Occupancy Analytics & Maintenance Ledger Tables -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1 p-0.5 rounded-md bg-[#EEF2EF] dark:bg-[#212C25] border border-[#DDE5E0] dark:border-[#29382F] text-xs">
                <button
                  type="button"
                  (click)="reportDetailTab.set('occupancy')"
                  [class]="
                    reportDetailTab() === 'occupancy'
                      ? 'min-h-[36px] px-2.5 py-1 rounded-[5px] font-semibold bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] transition-colors'
                      : 'min-h-[36px] px-2.5 py-1 rounded-[5px] font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] transition-colors'
                  "
                >
                  Room occupancy &amp; costs
                </button>
                <button
                  type="button"
                  (click)="reportDetailTab.set('maintenance')"
                  [class]="
                    reportDetailTab() === 'maintenance'
                      ? 'min-h-[36px] px-2.5 py-1 rounded-[5px] font-semibold bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] transition-colors'
                      : 'min-h-[36px] px-2.5 py-1 rounded-[5px] font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] transition-colors'
                  "
                >
                  Maintenance logs ({{ crms.workOrders().length }})
                </button>
              </div>

              <span class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                Exported into department financial CSV
              </span>
            </div>

            @if (reportDetailTab() === 'occupancy') {
              <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg overflow-hidden">
                <div class="p-3.5 border-b border-[#DDE5E0] dark:border-[#29382F] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div>
                    <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                      Facility occupancy &amp; operating costs
                    </h2>
                    <p class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                      Current seat utilization and hourly operating expense estimates by room.
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <label for="rep-room-search" class="sr-only">Search rooms</label>
                    <input
                      id="rep-room-search"
                      type="search"
                      [value]="reportSearch()"
                      (input)="onReportSearchInput($event)"
                      placeholder="Filter room..."
                      class="w-full sm:w-44 min-h-[44px] sm:min-h-[34px] px-2.5 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    <label for="rep-building-filter" class="sr-only">Filter by building</label>
                    <select
                      id="rep-building-filter"
                      [value]="reportBuildingFilter()"
                      (change)="onReportBuildingChange($event)"
                      class="min-h-[44px] sm:min-h-[34px] px-2.5 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      <option value="ALL">All buildings</option>
                      @for (bldg of reportBuildings(); track bldg) {
                        <option [value]="bldg">{{ bldg }}</option>
                      }
                    </select>
                    <label for="rep-sort" class="sr-only">Sort rooms</label>
                    <select
                      id="rep-sort"
                      [value]="reportSort()"
                      (change)="onReportSortChange($event)"
                      class="min-h-[44px] sm:min-h-[34px] px-2.5 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      <option value="name">Sort: Room code</option>
                      <option value="occupancy">Sort: Utilization</option>
                      <option value="cost">Sort: Hourly rate</option>
                    </select>
                    <span class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9] shrink-0">
                      {{ filteredReportRooms().length }} rooms
                    </span>
                  </div>
                </div>

                @if (filteredReportRooms().length === 0) {
                  <div class="p-8 text-center text-xs space-y-2">
                    <p class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">No rooms match your filters</p>
                    <button
                      type="button"
                      (click)="resetReportRoomFilters()"
                      class="min-h-[36px] px-3 py-1 rounded-md border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-xs font-medium"
                    >
                      Reset room filters
                    </button>
                  </div>
                } @else {
                  <!-- Desktop Table -->
                  <div class="hidden md:block overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                      <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-[#4B5A52] dark:text-[#A3B3A9]">
                        <tr>
                          <th class="py-2.5 px-4 font-semibold">Room &amp; building</th>
                          <th class="py-2.5 px-3 font-semibold text-right">Occupancy / Seats</th>
                          <th class="py-2.5 px-3 font-semibold">Status</th>
                          <th class="py-2.5 px-4 font-semibold text-right">Hourly rate</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] font-mono tabular-nums">
                        @for (r of filteredReportRooms(); track r.id) {
                          @let pct = r.capacity > 0 ? (r.occupancyCount / r.capacity) * 100 : 0;
                          <tr class="hover:bg-[#EDF3EE]/60 dark:hover:bg-[#212C25]/60">
                            <td class="py-3 px-4 font-sans">
                              <div class="font-mono font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ r.code }}</div>
                              <div class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">{{ r.name }} · {{ r.building }}</div>
                            </td>
                            <td class="py-3 px-3 text-right">
                              <span class="font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ r.occupancyCount }}</span> / {{ r.capacity }}
                              <div class="text-[10px] text-[#4B5A52] dark:text-[#A3B3A9]">{{ pct | number: '1.0-1' }}% full</div>
                            </td>
                            <td class="py-3 px-3 font-sans">
                              @if (r.availabilityState === 'Operational') {
                                <span class="inline-flex items-center gap-1 text-[#1B7F4B] dark:text-emerald-400 font-medium">
                                  <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">check_circle</mat-icon>
                                  <span>Operational</span>
                                </span>
                              } @else {
                                <span class="inline-flex items-center gap-1 text-[#B45309] dark:text-amber-300 font-semibold">
                                  <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">build_circle</mat-icon>
                                  <span>Maintenance</span>
                                </span>
                              }
                            </td>
                            <td class="py-3 px-4 text-right font-medium text-[#14201A] dark:text-[#EDF3EE]">
                              ₱{{ r.hourlyCostPhp | number }}/hr
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                  <!-- Mobile Stacked Cards -->
                  <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                    @for (r of filteredReportRooms(); track r.id) {
                      @let pct = r.capacity > 0 ? (r.occupancyCount / r.capacity) * 100 : 0;
                      <div class="p-3.5 space-y-2 text-xs">
                        <div class="flex items-start justify-between gap-2">
                          <div>
                            <span class="font-mono font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ r.code }}</span>
                            <div class="text-[#4B5A52] dark:text-[#A3B3A9]">{{ r.name }} · {{ r.building }}</div>
                          </div>
                          <span class="font-mono font-semibold text-[#14201A] dark:text-[#EDF3EE]">₱{{ r.hourlyCostPhp | number }}/hr</span>
                        </div>
                        <div class="flex items-center justify-between pt-1">
                          <span class="font-mono tabular-nums text-[#4B5A52] dark:text-[#A3B3A9]">
                            <strong class="text-[#14201A] dark:text-[#EDF3EE]">{{ r.occupancyCount }}</strong> / {{ r.capacity }} seats ({{ pct | number: '1.0-1' }}%)
                          </span>
                          @if (r.availabilityState === 'Operational') {
                            <span class="inline-flex items-center gap-1 text-[#1B7F4B] dark:text-emerald-400 font-medium">
                              <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">check_circle</mat-icon>
                              <span>Operational</span>
                            </span>
                          } @else {
                            <span class="inline-flex items-center gap-1 text-[#B45309] dark:text-amber-300 font-semibold">
                              <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">build_circle</mat-icon>
                              <span>Maintenance</span>
                            </span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            } @else {
              <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg overflow-hidden">
                <div class="p-3.5 border-b border-[#DDE5E0] dark:border-[#29382F] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div>
                    <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                      Facility maintenance work order ledger
                    </h2>
                    <p class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                      Logged repairs, priority levels, and committed repair costs.
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <label for="rep-maint-search" class="sr-only">Search maintenance tickets</label>
                    <input
                      id="rep-maint-search"
                      type="search"
                      [value]="maintSearch()"
                      (input)="onMaintSearchInput($event)"
                      placeholder="Ticket, room, or issue..."
                      class="w-full sm:w-44 min-h-[44px] sm:min-h-[34px] px-2.5 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    <label for="rep-maint-status" class="sr-only">Filter by ticket status</label>
                    <select
                      id="rep-maint-status"
                      [value]="maintStatusFilter()"
                      (change)="onMaintStatusChange($event)"
                      class="min-h-[44px] sm:min-h-[34px] px-2.5 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      <option value="ALL">All statuses</option>
                      <option value="Open">Open</option>
                      <option value="In Progress">In progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    <span class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9] shrink-0">
                      {{ filteredWorkOrders().length }} orders
                    </span>
                  </div>
                </div>

                @if (filteredWorkOrders().length === 0) {
                  <div class="p-8 text-center text-xs space-y-2">
                    <p class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">No maintenance tickets match your filters</p>
                    <button
                      type="button"
                      (click)="resetMaintFilters()"
                      class="min-h-[36px] px-3 py-1 rounded-md border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-xs font-medium"
                    >
                      Reset filters
                    </button>
                  </div>
                } @else {
                  <!-- Desktop Table -->
                  <div class="hidden md:block overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                      <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-[#4B5A52] dark:text-[#A3B3A9]">
                        <tr>
                          <th class="py-2.5 px-4 font-semibold">Ticket &amp; target</th>
                          <th class="py-2.5 px-3 font-semibold">Issue &amp; SLA</th>
                          <th class="py-2.5 px-3 font-semibold">Status</th>
                          <th class="py-2.5 px-4 font-semibold text-right">Est. repair cost</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] font-mono tabular-nums">
                        @for (wo of filteredWorkOrders(); track wo.id) {
                          <tr class="hover:bg-[#EDF3EE]/60 dark:hover:bg-[#212C25]/60">
                            <td class="py-3 px-4 font-sans">
                              <div class="font-mono font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ wo.ticketNo }}</div>
                              <div class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">{{ wo.targetName }}</div>
                            </td>
                            <td class="py-3 px-3 font-sans">
                              <div class="font-medium text-[#14201A] dark:text-[#EDF3EE] line-clamp-2" [title]="wo.issueType">{{ wo.issueType }}</div>
                              <div class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                                <span [class.text-red-700]="wo.priority === 'Critical'" [class.text-[#B45309]]="wo.priority === 'High'">Priority: {{ wo.priority }}</span>
                                · SLA: <span class="font-mono">{{ crms.formatTimestamp12Hour(wo.slaDeadline) }}</span>
                              </div>
                            </td>
                            <td class="py-3 px-3 font-sans">
                              <span
                                class="inline-flex items-center gap-1.5 text-xs font-medium"
                                [class]="
                                  wo.status === 'Resolved'
                                    ? 'text-[#1B7F4B] dark:text-emerald-400'
                                    : wo.status === 'In Progress'
                                      ? 'text-[#B45309] dark:text-amber-300'
                                      : 'text-red-700 dark:text-red-400'
                                "
                              >
                                <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">
                                  {{ wo.status === 'Resolved' ? 'check_circle' : wo.status === 'In Progress' ? 'build' : 'error_outline' }}
                                </mat-icon>
                                <span class="text-[#14201A] dark:text-[#EDF3EE]">{{ crms.formatSentenceCase(wo.status) }}</span>
                              </span>
                            </td>
                            <td class="py-3 px-4 text-right font-bold text-[#1B7F4B] dark:text-[#4ade80]">
                              ₱{{ wo.estimatedCostPhp | number }}
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                  <!-- Mobile Stacked Cards -->
                  <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                    @for (wo of filteredWorkOrders(); track wo.id) {
                      <div class="p-3.5 space-y-2 text-xs">
                        <div class="flex items-start justify-between gap-2">
                          <div>
                            <span class="font-mono font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ wo.ticketNo }}</span>
                            <div class="font-medium text-[#14201A] dark:text-[#EDF3EE] line-clamp-2" [title]="wo.issueType + ' · ' + wo.targetName">{{ wo.issueType }} · {{ wo.targetName }}</div>
                          </div>
                          <span class="font-mono font-bold text-[#1B7F4B] dark:text-[#4ade80]">₱{{ wo.estimatedCostPhp | number }}</span>
                        </div>
                        <div class="flex items-center justify-between pt-1">
                          <span class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                            Priority: {{ wo.priority }} · {{ crms.formatTimestamp12Hour(wo.slaDeadline) }}
                          </span>
                          <span class="font-sans font-medium text-[#14201A] dark:text-[#EDF3EE]">{{ crms.formatSentenceCase(wo.status) }}</span>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- ============================================================== -->
      <!-- 3. ADMIN (Audit Log, Staff Load, Cashier & Integrations)       -->
      <!-- ============================================================== -->
      @case ('security-ecosystem') {
        <div class="space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
            <div>
              <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
                Administrator governance
              </h1>
              <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                Audit logs, personnel allocation, cashier payment ledgers, and connected systems.
              </p>
            </div>

            <!-- Admin Sub-Section Selector -->
            <div class="flex items-center p-1 rounded-lg bg-[#EEF2EF] dark:bg-[#212C25] border border-[#DDE5E0] dark:border-[#29382F] text-sm sm:text-xs self-start sm:self-auto">
              <button
                type="button"
                (click)="adminSection.set('audit')"
                [class]="
                  adminSection() === 'audit'
                    ? 'min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 font-semibold rounded-md bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] shadow-2xs'
                    : 'min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 font-medium rounded-md text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                "
              >
                Audit log
              </button>
              <button
                type="button"
                (click)="adminSection.set('staff')"
                [class]="
                  adminSection() === 'staff'
                    ? 'min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 font-semibold rounded-md bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] shadow-2xs'
                    : 'min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 font-medium rounded-md text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                "
              >
                Staff load
              </button>
              <button
                type="button"
                (click)="adminSection.set('cashier')"
                [class]="
                  adminSection() === 'cashier'
                    ? 'min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 font-semibold rounded-md bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#4ade80] shadow-2xs'
                    : 'min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 font-medium rounded-md text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                "
              >
                Cashier
              </button>
            </div>
          </div>

          <!-- Admin Sub-Section 1: Audit Log & Security -->
          @if (adminSection() === 'audit') {
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div class="lg:col-span-7 bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg p-4 space-y-4">
                <div class="pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]">
                  <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Connected campus systems
                  </h2>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                    Connectors for Canvas LMS, SIS, Koha Library, and RFID turnstiles.
                  </p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  @for (intg of crms.integrations(); track intg.id) {
                    <div class="p-3 rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-2">
                      <div class="flex items-center justify-between font-mono text-[11px]">
                        <span class="font-bold">{{ intg.category }}</span>
                        <span class="text-[#1B7F4B] dark:text-emerald-400 font-medium">{{ intg.status }}</span>
                      </div>
                      <div class="font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ intg.systemName }}</div>
                      <div class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9] space-y-0.5">
                        <div class="font-mono">{{ intg.recordsSynced | number }} records synced</div>
                        <div>Last sync: <span class="font-mono">{{ crms.formatTimestamp12Hour(intg.lastSync) }}</span></div>
                      </div>
                      <button
                        type="button"
                        (click)="crms.syncEcosystemIntegration(intg.id)"
                        class="w-full min-h-[38px] py-1.5 text-xs font-medium rounded-md border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE]"
                      >
                        Sync now
                      </button>
                    </div>
                  }
                </div>
              </div>

              <!-- Immutable Audit Trail -->
              <div class="lg:col-span-5 bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg p-4 space-y-3">
                <div class="pb-3 border-b border-[#DDE5E0] dark:border-[#29382F] space-y-2.5">
                  <div class="flex items-center justify-between">
                    <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                      Security audit log ({{ filteredAuditLogs().length }} events)
                    </h2>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div class="sm:col-span-2">
                      <label for="audit-search" class="sr-only">Search audit events</label>
                      <input
                        id="audit-search"
                        type="search"
                        [value]="auditSearch()"
                        (input)="onAuditSearchInput($event)"
                        placeholder="Search actor, action, module..."
                        class="w-full min-h-[44px] sm:min-h-[34px] px-2.5 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                      />
                    </div>
                    <div>
                      <label for="audit-sev" class="sr-only">Filter by severity</label>
                      <select
                        id="audit-sev"
                        [value]="auditSeverityFilter()"
                        (change)="onAuditSeverityChange($event)"
                        class="w-full min-h-[44px] sm:min-h-[34px] px-2 py-1 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                      >
                        <option value="ALL">All severities</option>
                        <option value="Info">Info</option>
                        <option value="Warning">Warning</option>
                        <option value="Security">Security</option>
                      </select>
                    </div>
                  </div>
                </div>

                @if (filteredAuditLogs().length === 0) {
                  <div class="p-6 text-center text-xs text-[#4B5A52] dark:text-[#A3B3A9] border border-[#DDE5E0] dark:border-[#29382F] rounded-md bg-[#F7F9F8] dark:bg-[#121815]">
                    No audit events match your filter.
                  </div>
                } @else {
                  <div class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] max-h-[480px] overflow-y-auto border border-[#DDE5E0] dark:border-[#29382F] rounded-md bg-[#F7F9F8] dark:bg-[#121815]">
                    @for (log of filteredAuditLogs(); track log.id) {
                      <div class="p-3 text-xs space-y-1">
                        <div class="flex items-center justify-between font-mono text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                          <span>{{ crms.formatTimestamp12Hour(log.timestamp) }}</span>
                          <span
                            class="font-semibold"
                            [class]="
                              log.severity === 'Security'
                                ? 'text-red-700 dark:text-red-400'
                                : log.severity === 'Warning'
                                  ? 'text-[#B45309] dark:text-amber-300'
                                  : 'text-[#4B5A52] dark:text-[#A3B3A9]'
                            "
                          >
                            {{ crms.formatSentenceCase(log.severity) }}
                          </span>
                        </div>
                        <p class="font-medium text-[#14201A] dark:text-[#EDF3EE]">{{ log.action }}</p>
                        <p class="font-mono text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                          {{ log.actorName }} · {{ log.module }}
                        </p>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- Admin Sub-Section 2: Staff Load & Personnel Roster -->
          @if (adminSection() === 'staff') {
            <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg overflow-hidden">
              <div class="p-3.5 border-b border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-between gap-2">
                <div>
                  <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Faculty &amp; support staff load
                  </h2>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                    Weekly teaching and operational duty utilization across departments.
                  </p>
                </div>
                <button
                  type="button"
                  (click)="crms.setModule('staff')"
                  class="min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE] shrink-0"
                >
                  Manage in Staff
                </button>
              </div>
              <div class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                @for (member of crms.staff(); track member.id) {
                  @let loadPct = Math.min(100, Math.round((member.assignedHours / member.maxWeeklyHours) * 100));
                  <div class="p-4 space-y-2.5 text-xs">
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <span class="font-mono text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                          {{ member.employeeId }} · {{ member.role }} · {{ member.availability }}
                        </span>
                        <h3 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ member.name }}</h3>
                        <p class="text-[#4B5A52] dark:text-[#A3B3A9]">{{ member.department }} · {{ member.specialization }}</p>
                      </div>
                      <div class="font-mono tabular-nums text-sm font-bold text-[#14201A] dark:text-[#EDF3EE] shrink-0">
                        {{ member.assignedHours }} / {{ member.maxWeeklyHours }} hrs/wk ({{ loadPct }}%)
                      </div>
                    </div>
                    <div class="w-full h-2 bg-[#EEF2EF] dark:bg-[#212C25] rounded-[4px] overflow-hidden">
                      <div
                        class="h-full transition-all"
                        [class]="
                          loadPct >= 100
                            ? 'bg-red-700'
                            : loadPct >= 85
                              ? 'bg-amber-600'
                              : 'bg-[#1B7F4B] dark:bg-[#22c55e]'
                        "
                        [style.width.%]="loadPct"
                      ></div>
                    </div>
                    @if (member.assignments.length > 0) {
                      <div class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9] flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span class="font-medium text-[#14201A] dark:text-[#EDF3EE]">Active duties ({{ member.assignments.length }}):</span>
                        @for (asn of member.assignments.slice(0, 2); track asn.id) {
                          <span>{{ asn.title }} (<span class="font-mono">{{ asn.roomCode }}</span>)</span>
                        }
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- Admin Sub-Section 3: Cashier & Student Transactions -->
          @if (adminSection() === 'cashier') {
            <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg overflow-hidden">
              <div class="p-3.5 border-b border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-between gap-2">
                <div>
                  <h2 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Cashier &amp; student service transactions
                  </h2>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                    Verified GCash, Maya, RFID wallet, and cashier window settlements.
                  </p>
                </div>
                <button
                  type="button"
                  (click)="crms.setModule('student-services')"
                  class="min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE] dark:hover:bg-[#212C25] text-[#14201A] dark:text-[#EDF3EE] shrink-0"
                >
                  Open Cashier
                </button>
              </div>
              <!-- Desktop Table -->
              <div class="hidden md:block overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                  <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-[#4B5A52] dark:text-[#A3B3A9]">
                    <tr>
                      <th class="py-2.5 px-4 font-semibold">Receipt / Reference</th>
                      <th class="py-2.5 px-3 font-semibold">Student</th>
                      <th class="py-2.5 px-3 font-semibold">Particulars</th>
                      <th class="py-2.5 px-3 font-semibold">Date &amp; method</th>
                      <th class="py-2.5 px-4 font-semibold text-right">Amount (₱)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] font-mono tabular-nums">
                    @for (p of crms.payments(); track p.id) {
                      <tr class="hover:bg-[#EDF3EE]/60 dark:hover:bg-[#212C25]/60">
                        <td class="py-3 px-4 font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ p.referenceNo }}</td>
                        <td class="py-3 px-3 font-sans">{{ p.payerName }}</td>
                        <td class="py-3 px-3 font-sans text-[#4B5A52] dark:text-[#A3B3A9]">{{ p.description }}</td>
                        <td class="py-3 px-3 font-sans text-[#4B5A52] dark:text-[#A3B3A9]">
                          <div class="font-mono text-[11px] text-[#14201A] dark:text-[#EDF3EE]">{{ crms.formatTimestamp12Hour(p.timestamp) }}</div>
                          <div class="text-[11px]">{{ p.method }} · {{ crms.formatSentenceCase(p.status) }}</div>
                        </td>
                        <td class="py-3 px-4 text-right font-bold text-[#1B7F4B] dark:text-emerald-400">₱{{ p.amountPhp | number }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <!-- Mobile Stacked Cards -->
              <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                @for (p of crms.payments(); track p.id) {
                  <div class="p-3.5 space-y-1.5 text-xs">
                    <div class="flex items-center justify-between font-mono">
                      <span class="font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ p.referenceNo }}</span>
                      <span class="font-bold text-[#1B7F4B] dark:text-emerald-400">₱{{ p.amountPhp | number }}</span>
                    </div>
                    <div class="font-medium text-[#14201A] dark:text-[#EDF3EE]">{{ p.payerName }}</div>
                    <div class="text-[#4B5A52] dark:text-[#A3B3A9]">{{ p.description }}</div>
                    <div class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                      <span class="font-mono">{{ crms.formatTimestamp12Hour(p.timestamp) }}</span> · {{ p.method }} · {{ crms.formatSentenceCase(p.status) }}
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }
    }
  `,
})
export class OperationsAnalyticsSecurityView {
  readonly crms = inject(CrmsService);
  private readonly fb = inject(FormBuilder);
  readonly Math = Math;

  readonly statusFilter = signal<string>('ALL');
  readonly bookingSearch = signal<string>('');
  readonly selectedBookingDetails = signal<BookingRecord | null>(null);
  readonly highlightedWorkOrderId = signal<string | null>(null);
  readonly selectedBookingIds = signal<string[]>([]);
  readonly adminSection = signal<'audit' | 'staff' | 'cashier'>('audit');
  readonly reportDetailTab = signal<'occupancy' | 'maintenance'>('occupancy');

  readonly reportSearch = signal<string>('');
  readonly reportBuildingFilter = signal<string>('ALL');
  readonly reportSort = signal<'name' | 'occupancy' | 'cost'>('name');
  readonly maintSearch = signal<string>('');
  readonly maintStatusFilter = signal<'ALL' | 'Open' | 'In Progress' | 'Resolved'>('ALL');
  readonly auditSearch = signal<string>('');
  readonly auditSeverityFilter = signal<'ALL' | 'Info' | 'Warning' | 'Security'>('ALL');

  readonly selectedApiIntegration = signal<EcosystemIntegration | null>(
    this.crms.integrations()[0]
  );

  readonly workOrderForm = this.fb.nonNullable.group({
    targetRoomId: ['RM-101', Validators.required],
    issueType: ['HVAC Repair' as const, Validators.required],
    priority: ['High' as const, Validators.required],
    estimatedCostPhp: [6450, [Validators.required, Validators.min(500)]],
    blocksRoomAvailability: [true],
  });

  constructor() {
    effect(() => {
      const bookingId = this.crms.focusedBookingId();
      if (bookingId) {
        const match = this.crms.bookings().find((b) => b.id === bookingId);
        if (match) {
          this.selectedBookingDetails.set(match);
        }
        this.crms.focusedBookingId.set(null);
      }
    });

    effect(() => {
      const woId = this.crms.focusedWorkOrderId();
      if (woId) {
        this.highlightedWorkOrderId.set(woId);
        this.crms.focusedWorkOrderId.set(null);
      }
    });

    effect(() => {
      const tab = this.crms.focusedAdminSection();
      if (tab) {
        this.adminSection.set(tab);
        this.crms.focusedAdminSection.set(null);
      }
    });

    effect(() => {
      const initialStatus = this.crms.bookingsInitialStatus();
      if (initialStatus) {
        this.statusFilter.set(initialStatus);
        this.crms.bookingsInitialStatus.set(null);
      }
    });
  }

  readonly approvedBookingsCount = computed(
    () => this.crms.bookings().filter((b) => b.status === 'Approved').length
  );

  readonly rejectedBookingsCount = computed(
    () => this.crms.bookings().filter((b) => b.status === 'Rejected').length
  );

  readonly operationalRoomsCount = computed(
    () => this.crms.rooms().filter((r) => r.availabilityState === 'Operational').length
  );

  readonly reportBuildings = computed(() =>
    Array.from(new Set(this.crms.rooms().map((r) => r.building)))
  );

  readonly filteredBookings = computed(() => {
    const sf = this.statusFilter();
    const q = this.bookingSearch().trim().toLowerCase();
    return this.crms.bookings().filter((b) => {
      const matchesStatus = sf === 'ALL' || b.status === sf;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.targetName.toLowerCase().includes(q) ||
        b.requesterName.toLowerCase().includes(q) ||
        b.department.toLowerCase().includes(q)
      );
    });
  });

  readonly filteredReportRooms = computed(() => {
    const q = this.reportSearch().trim().toLowerCase();
    const bldg = this.reportBuildingFilter();
    const sortBy = this.reportSort();
    const list = this.crms.rooms().filter((r) => {
      if (bldg !== 'ALL' && r.building !== bldg) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.building.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'occupancy') {
        const pctA = a.capacity > 0 ? a.occupancyCount / a.capacity : 0;
        const pctB = b.capacity > 0 ? b.occupancyCount / b.capacity : 0;
        return pctB - pctA;
      }
      if (sortBy === 'cost') {
        return b.hourlyCostPhp - a.hourlyCostPhp;
      }
      return a.code.localeCompare(b.code);
    });
  });

  readonly filteredWorkOrders = computed(() => {
    const q = this.maintSearch().trim().toLowerCase();
    const st = this.maintStatusFilter();
    return this.crms.workOrders().filter((wo) => {
      if (st !== 'ALL' && wo.status !== st) return false;
      if (!q) return true;
      return (
        wo.ticketNo.toLowerCase().includes(q) ||
        wo.targetName.toLowerCase().includes(q) ||
        wo.issueType.toLowerCase().includes(q) ||
        wo.assignedStaffName.toLowerCase().includes(q)
      );
    });
  });

  readonly filteredAuditLogs = computed(() => {
    const q = this.auditSearch().trim().toLowerCase();
    const sev = this.auditSeverityFilter();
    return this.crms.auditLogs().filter((log) => {
      if (sev !== 'ALL' && log.severity !== sev) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.targetRef.toLowerCase().includes(q)
      );
    });
  });

  getPendingBookingConflict(b: BookingRecord): string | null {
    if (b.status !== 'Pending Approval') return null;
    if (b.resourceType !== 'Room' && b.resourceType !== 'Event') return null;
    const check = this.crms.checkRoomConflict(
      b.targetId,
      b.date,
      b.startTime,
      b.endTime,
      b.linkedCourseId,
      b.id,
      true
    );
    return check.hasConflict ? check.details || 'Schedule conflict detected' : null;
  }

  onStatusFilterChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  onBookingSearchInput(event: Event): void {
    this.bookingSearch.set((event.target as HTMLInputElement).value);
  }

  resetBookingFilters(): void {
    this.statusFilter.set('ALL');
    this.bookingSearch.set('');
  }

  onReportSearchInput(event: Event): void {
    this.reportSearch.set((event.target as HTMLInputElement).value);
  }

  onReportBuildingChange(event: Event): void {
    this.reportBuildingFilter.set((event.target as HTMLSelectElement).value);
  }

  onReportSortChange(event: Event): void {
    this.reportSort.set((event.target as HTMLSelectElement).value as 'name' | 'occupancy' | 'cost');
  }

  resetReportRoomFilters(): void {
    this.reportSearch.set('');
    this.reportBuildingFilter.set('ALL');
    this.reportSort.set('name');
  }

  onMaintSearchInput(event: Event): void {
    this.maintSearch.set((event.target as HTMLInputElement).value);
  }

  onMaintStatusChange(event: Event): void {
    this.maintStatusFilter.set(
      (event.target as HTMLSelectElement).value as 'ALL' | 'Open' | 'In Progress' | 'Resolved'
    );
  }

  resetMaintFilters(): void {
    this.maintSearch.set('');
    this.maintStatusFilter.set('ALL');
  }

  onAuditSearchInput(event: Event): void {
    this.auditSearch.set((event.target as HTMLInputElement).value);
  }

  onAuditSeverityChange(event: Event): void {
    this.auditSeverityFilter.set(
      (event.target as HTMLSelectElement).value as 'ALL' | 'Info' | 'Warning' | 'Security'
    );
  }

  confirmRejectBooking(b: BookingRecord): void {
    this.crms.requestConfirmation({
      title: `Reject reservation?`,
      consequence: `This will cancel "${b.title}" for ${b.targetName} on ${this.crms.formatFriendlyDate(b.date)}.`,
      confirmLabel: 'Reject reservation',
      severity: 'danger',
      onConfirm: () => {
        this.crms.updateBookingStatus(b.id, 'Rejected');
      },
    });
  }

  exportOccupancyAndMaintenanceCsv(): void {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const term = this.crms.currentTerm();
    const persona = this.crms.activePersona();

    const escapeCsv = (val: string | number | boolean | null | undefined): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const lines: string[] = [];

    // METADATA HEADER
    lines.push('========================================================================================');
    lines.push('BIÑAN CAMPUS RESOURCE MANAGEMENT SYSTEM (CRMS) - FINANCIAL & OCCUPANCY AUDIT REPORT');
    lines.push('========================================================================================');
    lines.push(`Academic Term,${escapeCsv(term)}`);
    lines.push(`Generated Timestamp,${escapeCsv(timestamp)}`);
    lines.push(`Exported By,${escapeCsv(persona.name + ' (' + persona.title + ')')}`);
    lines.push(`Reporting Department,${escapeCsv(persona.department)}`);
    lines.push('Currency,Philippine Peso (PHP ₱)');
    lines.push('');

    // SECTION 1: OCCUPANCY & FACILITY OPERATING EXPENSES
    lines.push('--- SECTION 1: CURRENT SPACE OCCUPANCY & FACILITY OPERATING EXPENSES ---');
    const occHeaders = [
      'Room Code',
      'Room Name',
      'Building',
      'Floor',
      'Type',
      'Capacity (Seats)',
      'Current Occupancy',
      'Occupancy Rate (%)',
      'Availability State',
      'Assigned Department',
      'Active Course / Event',
      'Schedule',
      'Hourly Rate (PHP)',
      'Energy Load (kW)',
      'Est. Daily Energy Cost (PHP)',
      'Est. Weekly Operating Cost (PHP)',
    ];
    lines.push(occHeaders.map(escapeCsv).join(','));

    const courses = this.crms.termCourses();
    const rooms = this.crms.rooms();

    for (const r of rooms) {
      const assignedCourse = courses.find((c) => c.constantRoomId === r.id || c.relocatedRoomId === r.id);
      const department = assignedCourse?.department || (r.building === 'Science & Innovation Wing' ? 'College of Science & Biotechnology' : 'College of Computing & Engineering');
      const activeEvent = assignedCourse ? `${assignedCourse.courseCode} - ${assignedCourse.courseTitle}` : (r.occupancyCount > 0 ? 'Study / Ad-hoc Reservation' : 'Idle / Available');
      const schedule = assignedCourse ? `${assignedCourse.scheduleDays} ${assignedCourse.startTime}-${assignedCourse.endTime}` : 'N/A';
      const occPct = r.capacity > 0 ? ((r.occupancyCount / r.capacity) * 100).toFixed(1) : '0.0';
      const dailyEnergyPhp = (r.energyKw * 10 * 12.5).toFixed(2);
      const weeklyOperatingPhp = (r.hourlyCostPhp * 40 + Number(dailyEnergyPhp) * 5).toFixed(2);

      const row = [
        r.code,
        r.name,
        r.building,
        `Floor ${r.floor}`,
        r.type,
        r.capacity,
        r.occupancyCount,
        `${occPct}%`,
        r.availabilityState,
        department,
        activeEvent,
        schedule,
        r.hourlyCostPhp.toFixed(2),
        r.energyKw.toFixed(1),
        dailyEnergyPhp,
        weeklyOperatingPhp,
      ];
      lines.push(row.map(escapeCsv).join(','));
    }
    lines.push('');

    // SECTION 2: MAINTENANCE WORK ORDER LOGS & FINANCIAL REPAIR COSTS
    lines.push('--- SECTION 2: MAINTENANCE WORK ORDER LOGS & EXPENSE TRACKING ---');
    const maintHeaders = [
      'Ticket No',
      'Facility Code',
      'Facility Name',
      'Issue Type',
      'Priority',
      'Blocks Availability',
      'Assigned Staff',
      'Status',
      'Estimated Cost (PHP)',
      'SLA Deadline',
      'Date Logged',
      'Charged Cost Center',
    ];
    lines.push(maintHeaders.map(escapeCsv).join(','));

    const workOrders = this.crms.workOrders();
    let totalMaintCost = 0;
    for (const wo of workOrders) {
      totalMaintCost += wo.estimatedCostPhp;
      const targetRoom = rooms.find((r) => r.id === wo.targetRoomId);
      const chargedDept = targetRoom?.building === 'Science & Innovation Wing'
        ? 'College of Science & Biotechnology (CSB-2026)'
        : targetRoom?.building === 'University Sports Complex'
          ? 'Physical Education & Athletics (PEA-2026)'
          : 'Facilities & Asset Management (FAM-2026)';

      const row = [
        wo.ticketNo,
        targetRoom?.code || wo.targetRoomId,
        wo.targetName,
        wo.issueType,
        wo.priority,
        wo.blocksRoomAvailability ? 'Yes (Offline)' : 'No (Operational)',
        wo.assignedStaffName,
        wo.status,
        wo.estimatedCostPhp.toFixed(2),
        wo.slaDeadline,
        wo.createdAt,
        chargedDept,
      ];
      lines.push(row.map(escapeCsv).join(','));
    }
    lines.push('');

    // SECTION 3: DEPARTMENT BUDGET & FINANCIAL ALLOCATIONS
    lines.push('--- SECTION 3: DEPARTMENT-LEVEL BUDGET ALLOCATIONS & BALANCES ---');
    const budgetHeaders = [
      'Department Code',
      'Department Name',
      'Cost Center Lead',
      'Allocated Budget (PHP)',
      'Disbursed Spent (PHP)',
      'Encumbered (PHP)',
      'Remaining Balance (PHP)',
      'Budget Utilization (%)',
      'Monthly Burn Rate (PHP)',
    ];
    lines.push(budgetHeaders.map(escapeCsv).join(','));

    let totalAlloc = 0;
    let totalSpent = 0;
    let totalEncumbered = 0;
    let totalAvail = 0;

    for (const b of this.crms.budgets()) {
      const avail = b.allocatedPhp - b.spentPhp - b.encumberedPhp;
      const utilPct = b.allocatedPhp > 0 ? (((b.spentPhp + b.encumberedPhp) / b.allocatedPhp) * 100).toFixed(1) : '0.0';
      totalAlloc += b.allocatedPhp;
      totalSpent += b.spentPhp;
      totalEncumbered += b.encumberedPhp;
      totalAvail += avail;

      const row = [
        b.code,
        b.department,
        b.costCenterLead,
        b.allocatedPhp.toFixed(2),
        b.spentPhp.toFixed(2),
        b.encumberedPhp.toFixed(2),
        avail.toFixed(2),
        `${utilPct}%`,
        b.monthlyBurnPhp.toFixed(2),
      ];
      lines.push(row.map(escapeCsv).join(','));
    }
    lines.push('');

    // SECTION 4: EXECUTIVE CONSOLIDATED SUMMARY
    lines.push('--- SECTION 4: CONSOLIDATED EXECUTIVE TOTALS ---');
    lines.push(`Total Campus Capacity (Seats),${this.crms.totalCapacity()}`);
    lines.push(`Total Occupancy Headcount,${this.crms.totalOccupancy()}`);
    lines.push(`Overall Campus Utilization Rate,${this.crms.campusUtilizationPct()}%`);
    lines.push(`Total Real-time Energy Load,${this.crms.totalEnergyKw()} kW`);
    lines.push(`Total Department Budget Allocated (PHP),₱${totalAlloc.toFixed(2)}`);
    lines.push(`Total Direct Expenditures Spent (PHP),₱${totalSpent.toFixed(2)}`);
    lines.push(`Total Encumbered Requisitions (PHP),₱${totalEncumbered.toFixed(2)}`);
    lines.push(`Total Net Available Funds (PHP),₱${totalAvail.toFixed(2)}`);
    lines.push(`Total Committed Maintenance Work Orders (PHP),₱${totalMaintCost.toFixed(2)}`);

    const csvContent = lines.join('\r\n');
    const filename = `binan-crms-financial-occupancy-report-${new Date().toISOString().slice(0, 10)}.csv`;
    this.downloadFile(csvContent, filename, 'text/csv;charset=utf-8;');
    this.crms.pushToast(
      'Financial CSV exported',
      `Downloaded occupancy analytics and maintenance logs (${filename}).`,
      'success'
    );
  }

  exportReportCsv(): void {
    this.exportOccupancyAndMaintenanceCsv();
  }

  exportReportJson(): void {
    const snapshot = {
      campus: 'Biñan Campus Resource Management System',
      term: this.crms.currentTerm(),
      rooms: this.crms.rooms(),
      termCourses: this.crms.termCourses(),
      budgets: this.crms.budgets(),
    };
    this.downloadFile(
      JSON.stringify(snapshot, null, 2),
      'binan-crms-snapshot.json',
      'application/json'
    );
    this.crms.pushToast('JSON exported', 'Downloaded campus state JSON.', 'success');
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    if (typeof window === 'undefined') return;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
