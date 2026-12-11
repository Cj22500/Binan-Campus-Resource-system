import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { CrmsService } from '../services/crms';

@Component({
  selector: 'app-staff-student-events-view',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (crms.activeModule()) {
      @case ('staff') {
        <div class="space-y-6">
          <div class="pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
            <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
              Faculty and staff resource allocation
            </h1>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
              Allocate weekly teaching, lab, and facility duties within HR workload limits.
            </p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Left 8 Cols: Personnel Roster & Teaching / Operations Load -->
            <div class="lg:col-span-8 bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
              @for (member of crms.staff(); track member.id) {
                @let loadPct = Math.min(100, Math.round((member.assignedHours / member.maxWeeklyHours) * 100));
                <div class="p-5 space-y-3.5">
                  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div class="text-xs font-mono text-[#4B5A52] dark:text-[#A3B3A9]">
                        {{ member.employeeId }} · {{ member.role }} · {{ member.department }}
                      </div>
                      <h2 class="text-base font-bold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                        {{ member.name }}
                      </h2>
                      <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                        {{ member.specialization }} · <span class="font-mono">{{ member.email }}</span>
                      </p>
                    </div>

                    <div class="text-left sm:text-right font-mono tabular-nums">
                      <span
                        class="text-xs font-semibold inline-flex items-center gap-1"
                        [class]="
                          member.availability === 'Available'
                            ? 'text-[#1B7F4B] dark:text-[#4ade80]'
                            : 'text-[#B45309] dark:text-amber-300'
                        "
                      >
                        <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">
                          {{ member.availability === 'Available' ? 'check_circle' : 'schedule' }}
                        </mat-icon>
                        <span>{{ member.availability }}</span>
                      </span>
                      <div class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                        {{ member.assignedHours }} / {{ member.maxWeeklyHours }} hrs/wk ({{ loadPct }}%)
                      </div>
                    </div>
                  </div>

                  <!-- Linear Workload Meter -->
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

                  <!-- Assigned Classes / Events / Tasks -->
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                    @for (asn of member.assignments; track asn.id) {
                      <div class="p-2.5 rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-xs">
                        <div class="flex items-center justify-between font-mono text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">
                          <span>{{ asn.type }}</span>
                          <span>{{ asn.hours }}h/wk · {{ asn.roomCode }}</span>
                        </div>
                        <p class="font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-1">
                          {{ asn.title }}
                        </p>
                        <p class="font-mono text-[11px] text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                          {{ asn.schedule }}
                        </p>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Right 4 Cols: Assign Personnel Form -->
            <div class="lg:col-span-4 bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] p-5 space-y-4">
              <div class="pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]">
                <h3 class="text-base font-bold text-[#14201A] dark:text-[#EDF3EE]">
                  Assign personnel to class or task
                </h3>
                <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                  Enforces weekly HR teaching and operations caps before assignment.
                </p>
              </div>

              @if (crms.activeRole() === 'Student') {
                <div class="p-3 rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                  Student accounts have read-only access to faculty schedules. Switch to Administrator or Faculty to allocate personnel.
                </div>
              } @else {
                @if (staffError()) {
                  <div role="alert" class="p-3 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-700/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
                    <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">error_outline</mat-icon>
                    <span>{{ staffError() }}</span>
                  </div>
                }

                <form [formGroup]="staffForm" (ngSubmit)="submitStaffAssignment()" class="space-y-3 text-xs">
                  <div>
                    <label for="stf-member" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Faculty or staff member <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <select
                      id="stf-member"
                      formControlName="staffId"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      @for (m of crms.staff(); track m.id) {
                        <option [value]="m.id">
                          {{ m.name }} ({{ m.assignedHours }}/{{ m.maxWeeklyHours }}h)
                        </option>
                      }
                    </select>
                  </div>

                  <div>
                    <label for="stf-title" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Assignment title <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="stf-title"
                      type="text"
                      formControlName="title"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (staffForm.controls.title.invalid && staffForm.controls.title.touched) {
                      <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Enter an assignment title.</p>
                    }
                  </div>

                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label for="stf-type" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                        Assignment type <span class="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <select
                        id="stf-type"
                        formControlName="type"
                        class="w-full min-h-[44px] sm:min-h-[38px] px-2.5 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                      >
                        <option value="Course Lecture">Course Lecture</option>
                        <option value="Lab Supervision">Lab Supervision</option>
                        <option value="Event Coordination">Event Coordination</option>
                        <option value="Facility Operations">Facility Operations</option>
                      </select>
                    </div>
                    <div>
                      <label for="stf-hours" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                        Weekly hours <span class="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <input
                        id="stf-hours"
                        type="number"
                        min="1"
                        formControlName="hours"
                        class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                      />
                      @if (staffForm.controls.hours.invalid && staffForm.controls.hours.touched) {
                        <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Minimum 1 hour.</p>
                      }
                    </div>
                  </div>

                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label for="stf-sched" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                        Schedule slot <span class="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <input
                        id="stf-sched"
                        type="text"
                        formControlName="schedule"
                        class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                      />
                      @if (staffForm.controls.schedule.invalid && staffForm.controls.schedule.touched) {
                        <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Enter a schedule slot.</p>
                      }
                    </div>
                    <div>
                      <label for="stf-room" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                        Assigned room <span class="text-red-700 dark:text-red-400">*</span>
                      </label>
                      <input
                        id="stf-room"
                        type="text"
                        formControlName="roomCode"
                        class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                      />
                      @if (staffForm.controls.roomCode.invalid && staffForm.controls.roomCode.touched) {
                        <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Enter a room code.</p>
                      }
                    </div>
                  </div>

                  <button
                    type="submit"
                    class="w-full min-h-[44px] sm:min-h-[38px] py-2 px-4 text-xs font-semibold bg-[#1B7F4B] hover:bg-[#16683D] text-white rounded-md transition-colors flex items-center justify-center gap-1.5"
                  >
                    <mat-icon class="!w-4 !h-4 !text-[16px]">person_add</mat-icon>
                    <span>Assign personnel</span>
                  </button>
                </form>
              }
            </div>
          </div>
        </div>
      }

      @case ('student-services') {
        <div class="space-y-6">
          <div class="pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
            <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
              Student ID badge, clearance, and cashier gateway
            </h1>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
              Inspect student RFID clearances, approve lab access requests, and settle campus fees.
            </p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <!-- Left 5 Cols: Digital RFID Badge & Student Directory -->
            <div class="lg:col-span-5 space-y-4">
              @if (selectedStudent(); as stu) {
                <div class="p-5 rounded-[10px] bg-[#14201A] text-[#EDF3EE] border border-[#29382F] space-y-4">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <p class="text-[11px] font-medium text-[#4ade80]">
                        Biñan campus identification pass
                      </p>
                      <h2 class="text-lg font-bold mt-1">{{ stu.name }}</h2>
                      <p class="text-xs text-[#A3B3A9]">
                        {{ stu.program }} · {{ stu.yearLevel }}
                      </p>
                    </div>
                    <mat-icon class="!w-5 !h-5 !text-[20px] text-[#4ade80]">contactless</mat-icon>
                  </div>

                  <div class="grid grid-cols-3 gap-3 items-center pt-3 border-t border-[#29382F]">
                    <div class="col-span-2 space-y-1.5 text-xs font-mono">
                      <div>
                        <span class="text-[#A3B3A9]">Student no: </span>
                        <span class="font-semibold">{{ stu.studentNumber }}</span>
                      </div>
                      <div>
                        <span class="text-[#A3B3A9]">RFID UID: </span>
                        <span class="text-[#4ade80] font-semibold">{{ stu.rfidUid }}</span>
                      </div>
                      <div>
                        <span class="text-[#A3B3A9]">Badge tier: </span>
                        <span>{{ stu.eligibilityTier }}</span>
                      </div>
                      <div class="flex items-center gap-1">
                        <span class="text-[#A3B3A9]">Status: </span>
                        <span
                          class="font-semibold"
                          [class]="
                            stu.clearanceStatus === 'Cleared'
                              ? 'text-[#4ade80]'
                              : 'text-amber-300'
                          "
                        >
                          {{ stu.clearanceStatus }}
                        </span>
                      </div>
                    </div>

                    <div class="bg-[#FFFFFF] p-2 rounded-md flex flex-col items-center justify-center text-[#14201A]">
                      <mat-icon class="!w-12 !h-12 !text-[48px]">qr_code_2</mat-icon>
                      <span class="text-[10px] font-sans font-semibold mt-0.5">QR verified</span>
                    </div>
                  </div>
                </div>
              }

              <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg p-4 space-y-2.5">
                <h3 class="text-xs font-bold text-[#14201A] dark:text-[#EDF3EE]">
                  Select student record to inspect or clear balance
                </h3>
                <div class="space-y-2">
                  @for (stu of crms.students(); track stu.id) {
                    <button
                      type="button"
                      (click)="selectStudent(stu.id)"
                      class="w-full text-left p-3 rounded-md border transition-colors text-xs flex items-center justify-between"
                      [class]="
                        selectedStudentId() === stu.id
                          ? 'border-[#1B7F4B] bg-[#EDF5F0] dark:border-[#4ade80] dark:bg-[#132a1c]/60'
                          : 'border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#EDF3EE]/60 dark:hover:bg-[#212C25]/60'
                      "
                    >
                      <div>
                        <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                          {{ stu.name }} ({{ stu.studentNumber }})
                        </div>
                        <div class="text-[#4B5A52] dark:text-[#A3B3A9] font-mono mt-0.5">
                          {{ stu.rfidUid }} · {{ stu.eligibilityTier }}
                        </div>
                      </div>
                      <div class="text-right font-mono tabular-nums">
                        <div
                          class="font-semibold flex items-center justify-end gap-1"
                          [class]="
                            stu.clearanceStatus === 'Cleared'
                              ? 'text-[#1B7F4B] dark:text-[#4ade80]'
                              : 'text-red-700 dark:text-red-400'
                          "
                        >
                          <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">
                            {{ stu.clearanceStatus === 'Cleared' ? 'check_circle' : 'error_outline' }}
                          </mat-icon>
                          <span>{{ stu.clearanceStatus }}</span>
                        </div>
                        <div class="text-[#4B5A52] dark:text-[#A3B3A9]">
                          Balance: ₱{{ stu.outstandingBalancePhp | number }}
                        </div>
                      </div>
                    </button>
                  }
                </div>
              </div>
            </div>

            <!-- Right 7 Cols: Cashier Payment Settlement & Service Requests -->
            <div class="lg:col-span-7 space-y-5">
              <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] p-5 space-y-4">
                <div class="pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]">
                  <h3 class="text-base font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Cashier payment gateway (GCash, Maya, Campus Card)
                  </h3>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                    Settling an overdue fine clears the student hold immediately and restores equipment borrowing privileges.
                  </p>
                </div>

                @if (paymentError()) {
                  <div role="alert" class="p-3 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-700/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
                    <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">error_outline</mat-icon>
                    <span>{{ paymentError() }}</span>
                  </div>
                }

                <form [formGroup]="paymentForm" (ngSubmit)="submitPayment()" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label for="pay-stu" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Student account <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <select
                      id="pay-stu"
                      formControlName="studentId"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      @for (s of crms.students(); track s.id) {
                        <option [value]="s.id">
                          {{ s.name }} (Due: ₱{{ s.outstandingBalancePhp }})
                        </option>
                      }
                    </select>
                  </div>

                  <div>
                    <label for="pay-method" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Payment channel <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <select
                      id="pay-method"
                      formControlName="method"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      <option value="GCash">GCash QR Ph</option>
                      <option value="Maya">Maya Business</option>
                      <option value="Campus Card">Biñan RFID Wallet</option>
                      <option value="Cashier">University Cashier Window</option>
                    </select>
                  </div>

                  <div>
                    <label for="pay-cat" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Fee category <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <select
                      id="pay-cat"
                      formControlName="category"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      <option value="Overdue Fine">Overdue Fine Settlement</option>
                      <option value="Equipment Deposit">Equipment Security Deposit</option>
                      <option value="Facility Rental">Student Org Facility Rental</option>
                      <option value="ID Replacement Fee">RFID ID Badge Replacement</option>
                    </select>
                  </div>

                  <div>
                    <label for="pay-amt" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Amount (PHP ₱) <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="pay-amt"
                      type="number"
                      min="50"
                      formControlName="amountPhp"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (paymentForm.controls.amountPhp.invalid && paymentForm.controls.amountPhp.touched) {
                      <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Minimum payment is ₱50.</p>
                    }
                  </div>

                  <div class="sm:col-span-2">
                    <label for="pay-desc" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Particulars <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="pay-desc"
                      type="text"
                      formControlName="description"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (paymentForm.controls.description.invalid && paymentForm.controls.description.touched) {
                      <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Enter payment particulars.</p>
                    }
                  </div>

                  <div class="sm:col-span-2">
                    <button
                      type="submit"
                      class="w-full min-h-[44px] sm:min-h-[38px] py-2 px-4 text-xs font-semibold bg-[#1B7F4B] hover:bg-[#16683D] text-white rounded-md transition-colors flex items-center justify-center gap-1.5"
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px]">payments</mat-icon>
                      <span>Record payment and clear hold</span>
                    </button>
                  </div>
                </form>

                <!-- Payment Ledger -->
                <div class="pt-3 border-t border-[#DDE5E0] dark:border-[#29382F] space-y-2">
                  <h4 class="text-xs font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Recent cashier receipts
                  </h4>
                  <div class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                    @for (tx of crms.payments().slice(0, 4); track tx.id) {
                      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs py-2">
                        <div>
                          <span class="font-mono font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ tx.referenceNo }}</span>
                          <span class="text-[#4B5A52] dark:text-[#A3B3A9]"> · {{ tx.payerName }} · {{ tx.description }}</span>
                          <div class="text-[11px] font-mono text-[#4B5A52] dark:text-[#A3B3A9]">
                            {{ crms.formatTimestamp12Hour(tx.timestamp) }}
                          </div>
                        </div>
                        <span class="font-mono font-bold text-[#1B7F4B] dark:text-[#4ade80] tabular-nums shrink-0">
                          ₱{{ tx.amountPhp | number }} ({{ tx.method }})
                        </span>
                      </div>
                    }
                  </div>
                </div>
              </div>

              <!-- Student Service Requests -->
              <div class="bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg p-4 space-y-3">
                <div>
                  <h3 class="text-sm font-bold text-[#14201A] dark:text-[#EDF3EE]">
                    Student access and service requests
                  </h3>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                    Approving a lab access request upgrades the student's RFID badge to Lab Certified.
                  </p>
                </div>

                <div class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] border border-[#DDE5E0] dark:border-[#29382F] rounded-md bg-[#F7F9F8] dark:bg-[#121815]">
                  @for (req of crms.serviceRequests(); track req.id) {
                    <div class="p-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                          {{ req.requestType }} · {{ req.studentName }} ({{ req.studentId }})
                        </div>
                        <p class="text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                          {{ req.details }} · Submitted {{ crms.formatFriendlyDate(req.submittedAt) }}
                        </p>
                      </div>
                      <div class="flex items-center gap-2 shrink-0">
                        <span
                          class="font-sans font-semibold flex items-center gap-1"
                          [class]="
                            req.status === 'Approved'
                              ? 'text-[#1B7F4B] dark:text-[#4ade80]'
                              : 'text-[#B45309] dark:text-amber-300'
                          "
                        >
                          <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">
                            {{ req.status === 'Approved' ? 'check_circle' : 'schedule' }}
                          </mat-icon>
                          <span>{{ crms.formatSentenceCase(req.status) }}</span>
                        </span>
                        @if (req.status === 'Pending' && crms.activeRole() !== 'Student') {
                          <button
                            type="button"
                            (click)="crms.approveServiceRequest(req.id)"
                            class="min-h-[34px] px-2.5 py-1 text-xs font-semibold bg-[#1B7F4B] text-white rounded-md hover:bg-[#16683D] flex items-center gap-1"
                          >
                            <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">check</mat-icon>
                            <span>Approve request</span>
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      @case ('events') {
        <div class="space-y-6">
          <div class="pb-5 border-b border-[#DDE5E0] dark:border-[#29382F]">
            <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
              Campus event and venue reservations
            </h1>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
              Review campus event schedules and reserve halls without double-booking.
            </p>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div class="lg:col-span-8 bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
              @for (ev of eventBookings(); track ev.id) {
                <div class="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div class="space-y-1 text-sm">
                    <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      <span class="font-mono">{{ crms.formatDateTime12Hour(ev.date, ev.startTime + '-' + ev.endTime) }}</span> · {{ ev.category }} · {{ ev.targetName }}
                    </div>
                    <h3 class="text-base font-bold text-[#14201A] dark:text-[#EDF3EE]">
                      {{ ev.title }}
                    </h3>
                    <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      Organizer: {{ ev.requesterName }} ({{ ev.department }}) · <span class="font-mono tabular-nums">{{ ev.attendees }}</span> attendees · Fee: <span class="font-mono tabular-nums">₱{{ ev.costPhp | number }}</span>
                    </p>
                  </div>

                  <div class="flex items-center gap-3 shrink-0 text-xs">
                    <span
                      class="font-sans font-semibold flex items-center gap-1"
                      [class]="
                        ev.status === 'Approved'
                          ? 'text-[#1B7F4B] dark:text-[#4ade80]'
                          : ev.status === 'Rejected'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-[#B45309] dark:text-amber-300'
                      "
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px]">
                        {{ ev.status === 'Approved' ? 'check_circle' : ev.status === 'Rejected' ? 'cancel' : 'schedule' }}
                      </mat-icon>
                      <span>{{ crms.formatSentenceCase(ev.status) }}</span>
                    </span>
                    @if (ev.status === 'Pending Approval' && (crms.activeRole() === 'Admin' || crms.activeRole() === 'Staff')) {
                      <button
                        type="button"
                        (click)="crms.updateBookingStatus(ev.id, 'Approved')"
                        class="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-semibold bg-[#1B7F4B] text-white rounded-lg hover:bg-[#16683D] flex items-center gap-1"
                      >
                        <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">check</mat-icon>
                        <span>Approve event</span>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>

            <!-- Schedule New Campus Event Form with Pre-Submit Conflict Detection -->
            <div class="lg:col-span-4 bg-[#FFFFFF] dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] p-5 space-y-4">
              <div class="pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]">
                <h3 class="text-base font-bold text-[#14201A] dark:text-[#EDF3EE]">
                  Reserve venue for campus event
                </h3>
                <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                  Checks venue availability against term courses and existing reservations before submission.
                </p>
              </div>

              @if (eventError()) {
                <div role="alert" class="p-3 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-700/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
                  <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">error_outline</mat-icon>
                  <span>{{ eventError() }}</span>
                </div>
              }

              @if (liveEventConflict(); as conflictMsg) {
                <div role="status" class="p-3 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-700/40 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                  <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">warning_amber</mat-icon>
                  <span>{{ conflictMsg }}</span>
                </div>
              }

              <form [formGroup]="eventForm" (ngSubmit)="submitEvent()" class="space-y-3 text-xs">
                <div>
                  <label for="ev-title" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                    Event title <span class="text-red-700 dark:text-red-400">*</span>
                  </label>
                  <input
                    id="ev-title"
                    type="text"
                    formControlName="title"
                    class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                  />
                  @if (eventForm.controls.title.invalid && eventForm.controls.title.touched) {
                    <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Enter an event title.</p>
                  }
                </div>

                <div>
                  <label for="ev-target" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                    Target venue <span class="text-red-700 dark:text-red-400">*</span>
                  </label>
                  <select
                    id="ev-target"
                    formControlName="targetId"
                    class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                  >
                    @for (rm of crms.rooms(); track rm.id) {
                      <option [value]="rm.id">{{ rm.code }} · {{ rm.name }} ({{ rm.capacity }} cap)</option>
                    }
                  </select>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label for="ev-cat" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Category <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <select
                      id="ev-cat"
                      formControlName="category"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-2.5 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    >
                      <option value="Seminar & Symposium">Seminar &amp; Symposium</option>
                      <option value="Club Activity">Club Activity</option>
                      <option value="Sports Tournament">Sports Tournament</option>
                    </select>
                  </div>
                  <div>
                    <label for="ev-att" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Attendees <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="ev-att"
                      type="number"
                      min="5"
                      formControlName="attendees"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono tabular-nums text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                    @if (eventForm.controls.attendees.invalid && eventForm.controls.attendees.touched) {
                      <p class="mt-1 text-[11px] text-red-700 dark:text-red-400">Minimum 5 attendees.</p>
                    }
                  </div>
                </div>

                <div class="grid grid-cols-3 gap-2">
                  <div>
                    <label for="ev-date" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Date <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="ev-date"
                      type="date"
                      formControlName="date"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-2 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                  </div>
                  <div>
                    <label for="ev-start" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      Start <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="ev-start"
                      type="time"
                      formControlName="startTime"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-2 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                  </div>
                  <div>
                    <label for="ev-end" class="block font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1">
                      End <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="ev-end"
                      type="time"
                      formControlName="endTime"
                      class="w-full min-h-[44px] sm:min-h-[38px] px-2 py-2 text-base sm:text-xs rounded-md bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  [disabled]="!!liveEventConflict()"
                  class="w-full min-h-[44px] sm:min-h-[38px] py-2 px-4 text-xs font-semibold bg-[#1B7F4B] hover:bg-[#16683D] disabled:opacity-40 text-white rounded-md transition-colors flex items-center justify-center gap-1.5"
                >
                  <mat-icon class="!w-4 !h-4 !text-[16px]">event_available</mat-icon>
                  <span>Reserve event venue</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      }
    }
  `,
})
export class StaffStudentEventsView {
  readonly crms = inject(CrmsService);
  private readonly fb = inject(FormBuilder);
  readonly Math = Math;

  readonly staffError = signal<string>('');
  readonly paymentError = signal<string>('');
  readonly eventError = signal<string>('');
  readonly selectedStudentId = signal<string>('STU-2');

  readonly eventDraft = signal({
    targetId: 'RM-104',
    date: '2026-11-09',
    startTime: '13:00',
    endTime: '17:00',
  });

  readonly selectedStudent = computed(() =>
    this.crms.students().find((s) => s.id === this.selectedStudentId()) || this.crms.students()[0]
  );

  readonly eventBookings = computed(() => this.crms.bookings());

  readonly staffForm = this.fb.nonNullable.group({
    staffId: ['STF-101', Validators.required],
    title: ['Undergraduate Thesis Defense Panelist', Validators.required],
    type: ['Event Coordination' as const, Validators.required],
    hours: [3, [Validators.required, Validators.min(1)]],
    schedule: ['Fri 14:00-17:00', Validators.required],
    roomCode: ['Rm 201, Student Union', Validators.required],
  });

  readonly paymentForm = this.fb.nonNullable.group({
    studentId: ['STU-2', Validators.required],
    method: ['GCash' as const, Validators.required],
    category: ['Overdue Fine' as const, Validators.required],
    amountPhp: [475, [Validators.required, Validators.min(50)]],
    description: ['Settlement of overdue lab equipment return fine (STU-2026-0412)', Validators.required],
  });

  readonly eventForm = this.fb.nonNullable.group({
    title: ['Biñan Engineering Capstone Colloquium', Validators.required],
    targetId: ['RM-104', Validators.required],
    category: ['Seminar & Symposium' as const, Validators.required],
    attendees: [180, [Validators.required, Validators.min(5)]],
    date: ['2026-11-09', Validators.required],
    startTime: ['13:00', Validators.required],
    endTime: ['17:00', Validators.required],
  });

  constructor() {
    this.eventForm.valueChanges.subscribe((val) => {
      this.eventDraft.set({
        targetId: val.targetId || 'RM-104',
        date: val.date || '2026-11-09',
        startTime: val.startTime || '13:00',
        endTime: val.endTime || '17:00',
      });
    });
  }

  readonly liveEventConflict = computed(() => {
    const d = this.eventDraft();
    if (!d.startTime || !d.endTime || d.startTime >= d.endTime) {
      return 'End time must be later than start time.';
    }
    const check = this.crms.checkRoomConflict(d.targetId, d.date, d.startTime, d.endTime);
    return check.hasConflict ? check.details || 'Selected venue has a scheduling conflict.' : null;
  });

  selectStudent(id: string): void {
    this.selectedStudentId.set(id);
    this.paymentError.set('');
    const stu = this.crms.students().find((s) => s.id === id);
    if (stu) {
      this.paymentForm.patchValue({
        studentId: stu.id,
        amountPhp: stu.outstandingBalancePhp > 0 ? stu.outstandingBalancePhp : 500,
        description:
          stu.outstandingBalancePhp > 0
            ? `Settlement of outstanding balance (${stu.studentNumber})`
            : `Refundable Equipment Security Deposit (${stu.studentNumber})`,
      });
    }
  }

  submitStaffAssignment(): void {
    this.staffError.set('');
    this.staffForm.markAllAsTouched();
    if (this.staffForm.invalid) {
      this.staffError.set('Please complete all required personnel assignment fields.');
      return;
    }
    const raw = this.staffForm.getRawValue();
    const res = this.crms.assignTaskToStaff(raw.staffId, {
      title: raw.title.trim(),
      type: raw.type,
      hours: Number(raw.hours),
      schedule: raw.schedule.trim(),
      roomCode: raw.roomCode.trim(),
    });
    if (!res.ok) {
      this.staffError.set(res.message);
      this.crms.pushToast('Workload cap reached', res.message, 'error');
    }
  }

  submitPayment(): void {
    this.paymentError.set('');
    this.paymentForm.markAllAsTouched();
    if (this.paymentForm.invalid) {
      this.paymentError.set('Enter a valid amount (minimum ₱50) and payment particulars.');
      return;
    }
    const raw = this.paymentForm.getRawValue();
    this.crms.processPayment({
      studentId: raw.studentId,
      method: raw.method,
      category: raw.category,
      amountPhp: Number(raw.amountPhp),
      description: raw.description.trim(),
    });
  }

  submitEvent(): void {
    this.eventError.set('');
    this.eventForm.markAllAsTouched();
    if (this.eventForm.invalid) {
      this.eventError.set('Please complete all required event details.');
      return;
    }
    const conflict = this.liveEventConflict();
    if (conflict) {
      this.eventError.set(conflict);
      return;
    }
    const raw = this.eventForm.getRawValue();
    const res = this.crms.createBooking({
      resourceType: 'Room',
      bookingSubtype: 'Campus Event',
      targetId: raw.targetId,
      title: raw.title.trim(),
      category: raw.category,
      department: this.crms.activePersona().department,
      date: raw.date,
      startTime: raw.startTime,
      endTime: raw.endTime,
      attendees: Number(raw.attendees),
      requiredEquipment: ['4K Laser Projector', 'PA Sound System'],
      autoAssigned: false,
    });
    if (!res.ok) {
      this.eventError.set(res.message);
      this.crms.pushToast('Venue conflict', res.message, 'error');
    }
  }
}
