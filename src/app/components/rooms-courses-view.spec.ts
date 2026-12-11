import { TestBed } from '@angular/core/testing';
import { RoomsCoursesView } from './rooms-courses-view';
import { CrmsService } from '../services/crms';

describe('RoomsCoursesView tag filtering', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoomsCoursesView],
    }).compileComponents();
  });

  it('exposes Lab, Quiet, and Collaborative tags from FacilityRoom data', () => {
    const fixture = TestBed.createComponent(RoomsCoursesView);
    const component = fixture.componentInstance;
    const crms = TestBed.inject(CrmsService);

    expect(crms.rooms().every((room) => Array.isArray(room.tags) && room.tags.length > 0)).toBe(true);
    expect(component.availableTags().slice(0, 3)).toEqual(['Lab', 'Quiet', 'Collaborative']);
  });

  it('filters campus rooms and course rooms by selected tags with live intersection counts', () => {
    const fixture = TestBed.createComponent(RoomsCoursesView);
    const component = fixture.componentInstance;

    const initialRoomCount = component.filteredRooms().length;
    const initialCourseCount = component.sortedAndFilteredCourses().length;

    component.activeTab.set('rooms');
    const quietBeforeLab = component.getTagMatchCount('Quiet');
    expect(quietBeforeLab).toBeGreaterThan(1);

    component.toggleTag('Lab');
    expect(component.filteredRooms().length).toBeGreaterThan(0);
    expect(component.filteredRooms().every((r) => r.tags.includes('Lab'))).toBe(true);
    expect(component.getTagMatchCount('Quiet')).toBe(1);
    expect(component.getTagMatchCount('Athletics')).toBe(0);

    expect(component.sortedAndFilteredCourses().length).toBeGreaterThan(0);
    expect(
      component.sortedAndFilteredCourses().every((course) => {
        const room = component.crms.getRoomById(course.constantRoomId);
        return !!room && room.tags.includes('Lab');
      })
    ).toBe(true);

    // Multi-tag intersection: Lab + Quiet -> Analytical Chemistry Wet Lab 204
    component.toggleTag('Quiet');
    expect(component.filteredRooms().map((r) => r.id)).toEqual(['RM-203']);
    expect(component.sortedAndFilteredCourses().map((c) => c.courseCode)).toEqual(['CHEM-201L']);

    // Clearing tags restores all rooms and courses
    component.clearTags();
    expect(component.filteredRooms().length).toBe(initialRoomCount);
    expect(component.sortedAndFilteredCourses().length).toBe(initialCourseCount);
  });

  it('indexes room tags in global search and routes Reserve through openQuickBookForRoom', () => {
    const fixture = TestBed.createComponent(RoomsCoursesView);
    const component = fixture.componentInstance;
    const crms = TestBed.inject(CrmsService);

    crms.globalSearchQuery.set('quiet');
    const quietHits = crms.globalSearchResults().filter((h) => h.categoryLabel === 'Room');
    expect(quietHits.length).toBeGreaterThan(0);
    expect(quietHits.some((h) => h.roomId === 'RM-402')).toBe(true);

    const targetRoom = crms.getRoomById('RM-402');
    expect(targetRoom).toBeTruthy();
    if (targetRoom) {
      component.reserveRoom(targetRoom);
    }
    expect(crms.quickBookModalOpen()).toBe(true);
    expect(crms.quickBookPresetRoomId()).toBe('RM-402');
  });

  it('consumes openRoomsWithPreset intent to switch tabs and apply initial tags', () => {
    const fixture = TestBed.createComponent(RoomsCoursesView);
    const component = fixture.componentInstance;
    const crms = TestBed.inject(CrmsService);

    crms.openRoomsWithPreset('rooms', ['Quiet']);
    fixture.detectChanges();

    expect(crms.activeModule()).toBe('rooms-courses');
    expect(component.activeTab()).toBe('rooms');
    expect(component.selectedTags()).toEqual(['Quiet']);
    expect(crms.roomsInitialTab()).toBeNull();
    expect(crms.roomsInitialTags()).toBeNull();
  });
});

