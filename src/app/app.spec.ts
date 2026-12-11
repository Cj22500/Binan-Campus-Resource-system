import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { CrmsService } from './services/crms';
import { OperationsAnalyticsSecurityView } from './components/operations-analytics-security-view';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App, OperationsAnalyticsSecurityView],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('syncs pre-selected room into bookingForm and filters Step 2 rooms by tags', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const crms = TestBed.inject(CrmsService);
    fixture.detectChanges();

    crms.openQuickBookForRoom('RM-201');
    fixture.detectChanges();

    expect(crms.quickBookModalOpen()).toBe(true);
    expect(app.bookingForm.controls.selectedRoomId.value).toBe('RM-201');
    expect(app.wizardPresetRoomId()).toBe('RM-201');
    expect(crms.quickBookPresetRoomId()).toBeNull();

    app.bookingForm.patchValue({
      date: '2026-11-05',
      startTime: '10:30',
      endTime: '12:00',
      attendees: 25,
    });
    const eligible = app.eligibleRoomsOnly();
    expect(eligible.length).toBeGreaterThan(0);
    expect(eligible[0]?.room.id).toBe('RM-201');

    app.toggleBookingTag('Lab');
    expect(app.filteredEligibleRooms().length).toBeGreaterThan(0);
    expect(app.filteredEligibleRooms().every((item) => item.room.tags.includes('Lab'))).toBe(true);

    app.clearBookingTags();
    expect(app.filteredEligibleRooms().length).toBe(eligible.length);
  });

  it('applies duration presets cleanly and navigates global search results via keyboard', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const crms = TestBed.inject(CrmsService);
    fixture.detectChanges();

    app.bookingForm.patchValue({ startTime: '10:00', endTime: '11:00' });
    app.applyDurationPreset(90);
    expect(app.bookingForm.controls.endTime.value).toBe('11:30');
    expect(app.bookingDurationMinutes()).toBe(90);

    crms.globalSearchQuery.set('quiet');
    app.searchDropdownOpen.set(true);
    app.activeSearchIndex.set(-1);

    app.onSearchKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(app.activeSearchIndex()).toBe(0);

    app.onSearchKeydown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(app.searchDropdownOpen()).toBe(false);
    expect(crms.globalSearchQuery()).toBe('');
  });

  it('applies bookingsInitialStatus quick-action intent to OperationsAnalyticsSecurityView', () => {
    const fixture = TestBed.createComponent(OperationsAnalyticsSecurityView);
    const view = fixture.componentInstance;
    const crms = TestBed.inject(CrmsService);

    crms.openBookingsWithFilter('Pending Approval');
    fixture.detectChanges();

    expect(crms.activeModule()).toBe('operations');
    expect(view.statusFilter()).toBe('Pending Approval');
    expect(crms.bookingsInitialStatus()).toBeNull();
  });
});

