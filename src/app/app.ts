import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { CrmsService } from './services/crms';
import { DigitalTwinView } from './components/digital-twin-view';
import { RoomsCoursesView } from './components/rooms-courses-view';
import { EquipmentLifecycleView } from './components/equipment-lifecycle-view';
import { StaffStudentEventsView } from './components/staff-student-events-view';
import { OperationsAnalyticsSecurityView } from './components/operations-analytics-security-view';
import { GeminiChatbot } from './components/gemini-chatbot';
import { BookingRecord, BuildingName, FacilityRoom, ModuleId, TermCourseAssignment, UserRole, WorkOrder } from './models/crms.models';

export interface NavItemDef {
  id: ModuleId;
  label: string;
  icon: string;
  group: 'core' | 'operations';
  adminOnly?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    DigitalTwinView,
    RoomsCoursesView,
    EquipmentLifecycleView,
    StaffStudentEventsView,
    OperationsAnalyticsSecurityView,
    GeminiChatbot,
  ],
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:keydown)': 'onGlobalKeydown($event)',
    '(document:click)': 'onDocumentClick($event)',
  },
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly crms = inject(CrmsService);
  private readonly fb = inject(FormBuilder);

  readonly globalSearchInput = viewChild<ElementRef<HTMLInputElement>>('globalSearchInput');

  readonly roles: UserRole[] = ['Admin', 'Faculty', 'Staff', 'Student'];
  readonly searchDropdownOpen = signal<boolean>(false);
  readonly activeSearchIndex = signal<number>(-1);
  readonly accountMenuOpen = signal<boolean>(false);
  readonly privacyModalOpen = signal<boolean>(false);
  readonly mobileSearchOpen = signal<boolean>(false);
  readonly moreSheetOpen = signal<boolean>(false);

  // Organized 2-group navigation exposing all campus modules cleanly
  readonly allNavItems: NavItemDef[] = [
    { id: 'overview', label: 'Home', icon: 'home', group: 'core' },
    { id: 'rooms-courses', label: 'Rooms', icon: 'meeting_room', group: 'core' },
    { id: 'digital-twin', label: 'Floorplan', icon: 'map', group: 'core' },
    { id: 'operations', label: 'Bookings', icon: 'calendar_month', group: 'core' },
    { id: 'equipment', label: 'Equipment', icon: 'inventory_2', group: 'core' },
    { id: 'analytics', label: 'Reports', icon: 'bar_chart', group: 'operations' },
    { id: 'staff', label: 'Staff', icon: 'badge', group: 'operations' },
    { id: 'student-services', label: 'Student Services', icon: 'school', group: 'operations' },
    { id: 'events', label: 'Events', icon: 'celebration', group: 'operations' },
    { id: 'security-ecosystem', label: 'Admin', icon: 'admin_panel_settings', group: 'operations', adminOnly: true },
  ];

  readonly visibleNavItems = computed(() => {
    const isAdmin = this.crms.activeRole() === 'Admin';
    return this.allNavItems.filter((item) => !item.adminOnly || isAdmin);
  });

  readonly coreNavItems = computed(() =>
    this.visibleNavItems().filter((item) => item.group === 'core')
  );

  readonly operationsNavItems = computed(() =>
    this.visibleNavItems().filter((item) => item.group === 'operations')
  );

  readonly activeModuleLabel = computed(() => {
    const current = this.crms.activeModule();
    return this.allNavItems.find((item) => item.id === current)?.label ?? 'Home';
  });

  readonly operationalRoomsCount = computed(
    () => this.crms.rooms().filter((r) => r.availabilityState === 'Operational').length
  );

  readonly freeRoomsCount = computed(
    () => this.crms.rooms().filter((r) => r.availabilityState === 'Operational' && r.occupancyCount === 0).length
  );

  readonly quietRoomsCount = computed(
    () =>
      this.crms
        .rooms()
        .filter((r) => r.availabilityState === 'Operational' && r.tags.includes('Quiet')).length
  );

  readonly labRoomsCount = computed(
    () =>
      this.crms
        .rooms()
        .filter((r) => r.availabilityState === 'Operational' && r.tags.includes('Lab')).length
  );

  readonly offlineRooms = computed(() =>
    this.crms.rooms().filter((r) => r.availabilityState !== 'Operational')
  );

  readonly studentLoanedAssets = computed(() => {
    const persona = this.crms.activePersona();
    return this.crms.equipment().filter(
      (e) =>
        e.availableQty < e.totalQty &&
        (e.currentHolderBadge === persona.badgeCode ||
          (e.currentHolderName || '').toLowerCase() === persona.name.toLowerCase())
    );
  });

  readonly openStudyPodsCount = computed(
    () =>
      this.crms
        .rooms()
        .filter(
          (r) =>
            r.availabilityState === 'Operational' &&
            (r.type === 'Study Pod' || r.building === 'Student Union Center')
        ).length
  );

  readonly userDisplayName = computed(() => {
    return this.crms.activePersona().name;
  });

  readonly userFirstName = computed(() => {
    const name = this.crms.activePersona().name;
    const clean = name.replace(/^(Dr\.|Engr\.|Prof\.|Dean)\s+/i, '').trim();
    if (clean.startsWith('Ma. ')) {
      const parts = clean.split(' ');
      return parts.length > 1 ? parts[1] : 'Theresa';
    }
    return clean.split(' ')[0] || clean;
  });

  readonly recentActivity = computed(() => {
    return this.crms.bookings().slice(0, 4);
  });

  readonly openMaintenanceOrders = computed(() =>
    this.crms.workOrders().filter((w) => w.status !== 'Resolved')
  );

  // ==========================================
  // GUIDED 3-STEP BOOKING FLOW
  // Step 1: Pick Date & Time
  // Step 2: Show Available Rooms with Capacity
  // Step 3: Review & Confirm
  // ==========================================
  readonly bookingStep = signal<1 | 2 | 3>(1);
  readonly bookingStep1Attempted = signal<boolean>(false);
  readonly showUnavailableRooms = signal<boolean>(false);
  readonly selectedBookingTags = signal<string[]>([]);
  readonly wizardPresetRoomId = signal<string | null>(null);
  readonly durationPresets = [
    { label: '1 hr', minutes: 60 },
    { label: '1.5 hrs', minutes: 90 },
    { label: '2 hrs', minutes: 120 },
  ] as const;

  readonly availableEquipmentOptions = [
    '4K Laser Projector',
    'Interactive Smartboard',
    'PA Sound System',
    'Lapel Audio Receiver',
    'Document Camera',
  ] as const;
  readonly selectedBookingEquipment = signal<string[]>([
    '4K Laser Projector',
    'Interactive Smartboard',
  ]);

  readonly bookingForm = this.fb.nonNullable.group({
    title: ['Inter-Departmental Curriculum Review', [Validators.required, Validators.minLength(3)]],
    category: [
      'Academic Class' as BookingRecord['category'],
      Validators.required,
    ],
    date: ['2026-11-05', Validators.required],
    startTime: ['10:30', Validators.required],
    endTime: ['12:00', Validators.required],
    attendees: [32, [Validators.required, Validators.min(1), Validators.max(300)]],
    selectedRoomId: ['RM-101', Validators.required],
  });

  // Track changes to recalculate available rooms
  readonly bookingEvaluationTrigger = signal<number>(0);

  readonly wizardPresetRoom = computed(() => {
    const id = this.wizardPresetRoomId();
    return id ? this.crms.getRoomById(id) ?? null : null;
  });

  constructor() {
    this.bookingForm.valueChanges.subscribe(() => {
      this.bookingEvaluationTrigger.update((v) => v + 1);
    });

    effect(() => {
      const isOpen = this.crms.quickBookModalOpen();
      const presetRoomId = this.crms.quickBookPresetRoomId();
      if (!isOpen || !presetRoomId) return;
      this.bookingForm.patchValue({ selectedRoomId: presetRoomId });
      this.wizardPresetRoomId.set(presetRoomId);
      this.bookingStep1Attempted.set(false);
      this.showUnavailableRooms.set(false);
      this.selectedBookingTags.set([]);
      this.bookingStep.set(1);
      this.bookingEvaluationTrigger.update((v) => v + 1);
      this.crms.quickBookPresetRoomId.set(null);
    });
  }

  readonly bookingTimeOrderError = computed(() => {
    this.bookingEvaluationTrigger();
    const raw = this.bookingForm.getRawValue();
    if (!raw.startTime || !raw.endTime) return null;
    return raw.startTime >= raw.endTime ? 'End time must be later than start time.' : null;
  });

  readonly bookingDurationHours = computed(() => {
    this.bookingEvaluationTrigger();
    const raw = this.bookingForm.getRawValue();
    return this.crms.calculateDurationHours(raw.startTime, raw.endTime);
  });

  readonly bookingDurationMinutes = computed(() =>
    Math.round(this.bookingDurationHours() * 60)
  );

  readonly bookingDurationLabel = computed(() => {
    this.bookingEvaluationTrigger();
    const raw = this.bookingForm.getRawValue();
    return this.crms.formatDurationLabel(raw.startTime, raw.endTime);
  });

  // Available operational rooms for selected date & time in Step 2
  readonly availableRoomsForBooking = computed(() => {
    this.bookingEvaluationTrigger();
    const raw = this.bookingForm.getRawValue();
    const date = raw.date;
    const start = raw.startTime;
    const end = raw.endTime;
    const neededSeats = Number(raw.attendees) || 1;

    return this.crms.rooms().map((rm) => {
      const isOperational = rm.availabilityState === 'Operational';
      const hasSeatCapacity = rm.capacity >= neededSeats;
      const conflictCheck = isOperational
        ? this.crms.checkRoomConflict(rm.id, date, start, end)
        : { hasConflict: true, details: `${rm.code} is under maintenance.` };

      const isEligible = isOperational && hasSeatCapacity && !conflictCheck.hasConflict;

      return {
        room: rm,
        isEligible,
        isOperational,
        hasSeatCapacity,
        hasConflict: conflictCheck.hasConflict,
        conflictDetails: !hasSeatCapacity
          ? `Capacity too small (${rm.capacity} of ${neededSeats} seats needed).`
          : conflictCheck.details,
      };
    });
  });

  readonly eligibleRoomsOnly = computed(() => {
    this.bookingEvaluationTrigger();
    const preferredId = this.bookingForm.controls.selectedRoomId.value;
    const eligible = this.availableRoomsForBooking().filter((r) => r.isEligible);
    return [...eligible].sort((a, b) => {
      if (a.room.id === preferredId) return -1;
      if (b.room.id === preferredId) return 1;
      return 0;
    });
  });

  readonly bookingAvailableTags = computed(() => {
    const priorityOrder = ['Lab', 'Quiet', 'Collaborative'];
    const tagSet = new Set<string>();
    for (const item of this.eligibleRoomsOnly()) {
      for (const tag of item.room.tags) {
        tagSet.add(tag);
      }
    }
    const prioritized = priorityOrder.filter((t) => tagSet.has(t));
    const remaining = Array.from(tagSet)
      .filter((t) => !priorityOrder.includes(t))
      .sort((a, b) => a.localeCompare(b));
    return [...prioritized, ...remaining];
  });

  readonly filteredEligibleRooms = computed(() => {
    const activeTags = this.selectedBookingTags();
    const eligible = this.eligibleRoomsOnly();
    if (activeTags.length === 0) return eligible;
    return eligible.filter((item) =>
      activeTags.every((t) => item.room.tags.includes(t))
    );
  });

  readonly unavailableRoomsOnly = computed(() =>
    this.availableRoomsForBooking().filter((r) => !r.isEligible)
  );

  // Selected room object
  readonly currentlySelectedRoom = computed(() => {
    this.bookingEvaluationTrigger();
    const raw = this.bookingForm.getRawValue();
    return this.crms.getRoomById(raw.selectedRoomId);
  });

  readonly currentlySelectedRoomCostPhp = computed(() => {
    const room = this.currentlySelectedRoom();
    if (!room) return 0;
    return Math.round(room.hourlyCostPhp * this.bookingDurationHours());
  });

  // Nearest alternative room when preferred room is conflicted or unavailable
  readonly nearestAlternativeRoom = computed(() => {
    const current = this.currentlySelectedRoom();
    const eligible = this.eligibleRoomsOnly();
    if (!eligible.length) return null;
    if (current && current.availabilityState === 'Operational') {
      const curEligible = eligible.find((e) => e.room.id === current.id);
      if (curEligible) return null; // Current room is already fine
    }
    // Return first eligible room closest in capacity
    return eligible[0]?.room || null;
  });

  onEscape(): void {
    this.searchDropdownOpen.set(false);
    this.activeSearchIndex.set(-1);
    this.accountMenuOpen.set(false);
    this.moreSheetOpen.set(false);
    this.privacyModalOpen.set(false);
    if (this.crms.confirmDialog().open) {
      this.crms.closeConfirmation();
      return;
    }
    if (this.crms.quickBookModalOpen()) {
      this.closeBookingWizard();
    }
  }

  onGlobalKeydown(event: KeyboardEvent): void {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    const inputEl = this.globalSearchInput()?.nativeElement;
    if (inputEl && inputEl.offsetParent !== null) {
      event.preventDefault();
      inputEl.focus();
      inputEl.select();
    }
  }

  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target?.closest('[data-global-search]')) {
      this.searchDropdownOpen.set(false);
      this.activeSearchIndex.set(-1);
    }
    if (!target?.closest('[data-account-menu]')) {
      this.accountMenuOpen.set(false);
    }
  }

  toggleBookingEquipment(name: string): void {
    this.selectedBookingEquipment.update((list) =>
      list.includes(name) ? list.filter((item) => item !== name) : [...list, name]
    );
  }

  applyDurationPreset(minutes: number): void {
    const startRaw = this.bookingForm.controls.startTime.value || '09:00';
    const [hStr, mStr] = startRaw.split(':');
    const startH = Number(hStr);
    const startM = Number(mStr);
    if (Number.isNaN(startH) || Number.isNaN(startM)) return;
    const totalEnd = Math.min(23 * 60 + 45, startH * 60 + startM + minutes);
    const endH = Math.floor(totalEnd / 60);
    const endM = totalEnd % 60;
    const formatted = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
    this.bookingForm.patchValue({ endTime: formatted });
    this.bookingEvaluationTrigger.update((v) => v + 1);
  }

  clearWizardPresetRoom(): void {
    this.wizardPresetRoomId.set(null);
  }

  isBookingTagSelected(tag: string): boolean {
    return this.selectedBookingTags().includes(tag);
  }

  toggleBookingTag(tag: string): void {
    this.selectedBookingTags.update((tags) =>
      tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]
    );
  }

  clearBookingTags(): void {
    this.selectedBookingTags.set([]);
  }

  getRoomBookingCost(hourlyCostPhp: number): number {
    return Math.round(hourlyCostPhp * this.bookingDurationHours());
  }

  setModule(id: ModuleId): void {
    this.moreSheetOpen.set(false);
    this.mobileSearchOpen.set(false);
    if (this.crms.activeModule() !== id) {
      this.crms.triggerSkeletonTransition();
      this.crms.activeModule.set(id);
    }
  }

  setRole(role: UserRole): void {
    this.crms.setRole(role);
    this.crms.pushToast(
      `Role switched to ${role}`,
      `Viewing as ${this.crms.activePersona().name} (${this.crms.activePersona().title}).`,
      'info'
    );
  }

  onGlobalSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.crms.globalSearchQuery.set(val);
    const hasQuery = val.trim().length > 1;
    this.searchDropdownOpen.set(hasQuery);
    this.activeSearchIndex.set(hasQuery ? 0 : -1);
  }

  onSearchKeydown(event: KeyboardEvent): void {
    const results = this.crms.globalSearchResults();
    if (!results.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.searchDropdownOpen.set(true);
      this.activeSearchIndex.update((idx) => (idx + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.searchDropdownOpen.set(true);
      this.activeSearchIndex.update((idx) => (idx <= 0 ? results.length - 1 : idx - 1));
    } else if (event.key === 'Enter' && this.searchDropdownOpen()) {
      const idx = this.activeSearchIndex();
      const target = results[idx >= 0 ? idx : 0];
      if (target) {
        event.preventDefault();
        this.selectSearchResult(target);
      }
    }
  }

  selectSearchResult(item: {
    id: string;
    label: string;
    meta: string;
    categoryLabel?: string;
    module: ModuleId;
    roomId?: string;
    building?: BuildingName;
    courseId?: string;
    equipmentId?: string;
    bookingId?: string;
    workOrderId?: string;
    adminTab?: 'audit' | 'staff' | 'cashier';
  }): void {
    if (item.building) {
      this.crms.selectedBuilding.set(item.building);
    }
    if (item.roomId) {
      this.crms.selectedRoomId.set(item.roomId);
    }
    if (item.courseId) {
      this.crms.focusedCourseId.set(item.courseId);
    }
    if (item.equipmentId) {
      this.crms.focusedEquipmentId.set(item.equipmentId);
    }
    if (item.bookingId) {
      this.crms.focusedBookingId.set(item.bookingId);
    }
    if (item.workOrderId) {
      this.crms.focusedWorkOrderId.set(item.workOrderId);
    }
    if (item.adminTab) {
      this.crms.focusedAdminSection.set(item.adminTab);
    }
    this.setModule(item.module);
    this.searchDropdownOpen.set(false);
    this.activeSearchIndex.set(-1);
    this.crms.globalSearchQuery.set('');
  }

  clearGlobalSearch(): void {
    this.crms.globalSearchQuery.set('');
    this.searchDropdownOpen.set(false);
    this.activeSearchIndex.set(-1);
  }

  jumpToCourseRelocation(course: TermCourseAssignment): void {
    this.crms.relocationCourseId.set(course.id);
    this.setModule('rooms-courses');
  }

  inspectRoomOnFloorplan(roomId: string): void {
    const room = this.crms.getRoomById(roomId);
    if (room) {
      this.crms.selectedBuilding.set(room.building);
    }
    this.crms.selectedRoomId.set(roomId);
    this.setModule('digital-twin');
  }

  advanceWorkOrder(wo: WorkOrder): void {
    const nextStatus: WorkOrder['status'] =
      wo.status === 'Open' ? 'In Progress' : 'Resolved';
    this.crms.updateWorkOrderStatus(wo.id, nextStatus);
  }

  confirmResetDemoData(): void {
    this.crms.requestConfirmation({
      title: 'Reset campus operational data?',
      consequence:
        'All rooms, term course assignments, equipment loans, and approval queues will return to their initial baseline. Any unsaved reservations created in this session will be overwritten.',
      confirmLabel: 'Reset all data',
      severity: 'danger',
      onConfirm: () => {
        this.crms.resetDemoData();
      },
    });
  }

  // ==========================================
  // GUIDED BOOKING WIZARD HANDLERS
  // ==========================================
  openBookingWizard(preset?: {
    roomId?: string;
    category?: BookingRecord['category'];
    title?: string;
  }): void {
    if (preset?.roomId) {
      this.bookingForm.patchValue({ selectedRoomId: preset.roomId });
      this.wizardPresetRoomId.set(preset.roomId);
    } else {
      this.wizardPresetRoomId.set(null);
    }
    if (preset?.category) {
      this.bookingForm.patchValue({ category: preset.category });
    }
    if (preset?.title) {
      this.bookingForm.patchValue({ title: preset.title });
    }
    this.bookingStep1Attempted.set(false);
    this.showUnavailableRooms.set(false);
    this.selectedBookingTags.set([]);
    this.bookingStep.set(1);
    this.bookingEvaluationTrigger.update((v) => v + 1);
    this.crms.quickBookPresetRoomId.set(null);
    this.crms.quickBookModalOpen.set(true);
  }

  closeBookingWizard(): void {
    this.crms.quickBookModalOpen.set(false);
    this.crms.quickBookPresetRoomId.set(null);
    this.wizardPresetRoomId.set(null);
    this.bookingStep.set(1);
    this.bookingStep1Attempted.set(false);
    this.showUnavailableRooms.set(false);
    this.selectedBookingTags.set([]);
  }

  goToBookingStep2(): void {
    this.bookingStep1Attempted.set(true);
    this.bookingForm.markAllAsTouched();
    const raw = this.bookingForm.getRawValue();
    if (
      this.bookingForm.controls.title.invalid ||
      this.bookingForm.controls.date.invalid ||
      this.bookingForm.controls.startTime.invalid ||
      this.bookingForm.controls.endTime.invalid ||
      this.bookingForm.controls.attendees.invalid ||
      raw.startTime >= raw.endTime
    ) {
      this.crms.pushToast(
        'Check required fields',
        raw.startTime >= raw.endTime
          ? 'End time must be later than start time.'
          : 'Please provide a valid title, date, times, and expected attendance.',
        'warning'
      );
      return;
    }
    this.bookingEvaluationTrigger.update((v) => v + 1);
    // Auto-select first eligible room if current is conflicted
    const current = this.currentlySelectedRoom();
    const eligible = this.eligibleRoomsOnly();
    if (!current || current.availabilityState !== 'Operational' || !eligible.some((e) => e.room.id === current.id)) {
      if (eligible.length > 0) {
        this.bookingForm.patchValue({ selectedRoomId: eligible[0].room.id });
      }
    }
    this.bookingStep.set(2);
  }

  selectRoomForBooking(room: FacilityRoom): void {
    this.bookingForm.patchValue({ selectedRoomId: room.id });
    this.bookingStep.set(3);
  }

  confirmBookingSubmission(): void {
    const raw = this.bookingForm.getRawValue();
    const res = this.crms.createBooking({
      resourceType: 'Room',
      bookingSubtype: 'Ad-Hoc Reservation',
      targetId: raw.selectedRoomId,
      title: raw.title,
      category: raw.category,
      department: this.crms.activePersona().department,
      date: raw.date,
      startTime: raw.startTime,
      endTime: raw.endTime,
      attendees: Number(raw.attendees),
      requiredEquipment: this.selectedBookingEquipment(),
      autoAssigned: false,
    });

    if (res.ok) {
      this.closeBookingWizard();
    } else {
      this.crms.pushToast('Reservation conflict', res.message, 'error');
    }
  }
}
