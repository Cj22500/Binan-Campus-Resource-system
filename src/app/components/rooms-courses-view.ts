import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { CrmsService } from '../services/crms';
import { FacilityRoom, TermCourseAssignment } from '../models/crms.models';

@Component({
  selector: 'app-rooms-courses-view',
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div class="space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#DDE5E0] dark:border-[#29382F]">
        <div>
          <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
            Rooms &amp; course schedules
          </h1>
          <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
            Browse campus spaces or check standard course rooms for {{ crms.currentTerm() }}.
          </p>
        </div>

        @if (crms.activeRole() === 'Admin') {
          <button
            type="button"
            (click)="assignDrawerOpen.set(true)"
            class="min-h-[44px] sm:min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs shrink-0"
          >
            <mat-icon class="!w-4 !h-4 !text-[18px]">add</mat-icon>
            <span>Assign room</span>
          </button>
        }
      </div>

      <!-- Disrupted Fixed Course Rooms Banner -->
      @if (crms.disruptedTermCourses().length > 0) {
        <div class="px-4 py-3.5 rounded-[10px] bg-amber-50/90 dark:bg-amber-950/40 border border-amber-700/35 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
          <div class="flex items-center gap-2.5 text-amber-950 dark:text-amber-200">
            <mat-icon class="!w-5 !h-5 !text-[20px] text-amber-700 dark:text-amber-400 shrink-0">warning_amber</mat-icon>
            <span class="font-medium">
              {{ crms.disruptedTermCourses().length }} course rooms are offline for maintenance
            </span>
          </div>
          <button
            type="button"
            (click)="crms.setModule('digital-twin')"
            class="text-sm font-semibold text-amber-900 dark:text-amber-300 hover:underline inline-flex items-center gap-1 self-start sm:self-auto shrink-0"
          >
            <span>View on floorplan</span>
            <mat-icon class="!w-4 !h-4 !text-[16px]">arrow_forward</mat-icon>
          </button>
        </div>
      }

      <!-- Unified Inline View Switcher, Search, and Room Tag Filter Bar -->
      <div class="p-4 sm:p-5 rounded-[10px] bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-center gap-3 pb-3.5 border-b border-[#DDE5E0] dark:border-[#29382F]">
          <div role="tablist" aria-label="Rooms view mode" class="inline-flex items-center rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-[#F7F9F8] dark:bg-[#121815] p-1 self-start shrink-0">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === 'courses'"
              (click)="activeTab.set('courses')"
              class="min-h-[38px] px-3.5 py-1.5 rounded-md text-sm sm:text-xs transition-colors inline-flex items-center gap-1.5"
              [class]="
                activeTab() === 'courses'
                  ? 'bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#34D399] font-semibold shadow-2xs'
                  : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
              "
            >
              <mat-icon class="!w-4 !h-4 !text-[16px]">calendar_view_week</mat-icon>
              <span>Course rooms ({{ sortedAndFilteredCourses().length }})</span>
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === 'rooms'"
              (click)="activeTab.set('rooms')"
              class="min-h-[38px] px-3.5 py-1.5 rounded-md text-sm sm:text-xs transition-colors inline-flex items-center gap-1.5"
              [class]="
                activeTab() === 'rooms'
                  ? 'bg-white dark:bg-[#19221D] text-[#1B7F4B] dark:text-[#34D399] font-semibold shadow-2xs'
                  : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
              "
            >
              <mat-icon class="!w-4 !h-4 !text-[16px]">meeting_room</mat-icon>
              <span>All rooms ({{ filteredRooms().length }})</span>
            </button>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div class="relative flex-1 min-w-[200px]">
              <label for="course-table-search" class="sr-only">Search rooms and courses</label>
              <mat-icon class="!w-4 !h-4 !text-[16px] text-[#4B5A52] dark:text-[#A3B3A9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</mat-icon>
              <input
                id="course-table-search"
                type="search"
                placeholder="Search room, course, teacher, or tag..."
                [value]="courseSearch()"
                (input)="onCourseSearch($event)"
                class="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-3 py-2 text-base sm:text-sm rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] placeholder:text-[#4B5A52]/70 dark:placeholder:text-[#A3B3A9]/70 focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30 focus:border-[#1B7F4B]"
              />
            </div>

            @if (activeTab() === 'courses') {
              <div class="flex items-center gap-2 shrink-0">
                <label for="course-days-filter" class="sr-only">Schedule days</label>
                <select
                  id="course-days-filter"
                  [value]="daysFilter()"
                  (change)="onDaysFilterChange($event)"
                  class="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30 focus:border-[#1B7F4B]"
                >
                  <option value="ALL">All days</option>
                  <option value="MWF">MWF</option>
                  <option value="TTh">TTh</option>
                  <option value="Sat">Sat</option>
                </select>
              </div>
            }

            @if (hasActiveFilters()) {
              <button
                type="button"
                (click)="resetCourseFilters()"
                class="min-h-[40px] px-2.5 text-sm sm:text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE] inline-flex items-center gap-1 self-start sm:self-auto shrink-0"
              >
                <mat-icon class="!w-4 !h-4 !text-[16px]">close</mat-icon>
                <span>Clear filters</span>
              </button>
            }
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Filter rooms by tag">
          <span class="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] mr-1">
            <mat-icon class="!w-4 !h-4 !text-[16px]">sell</mat-icon>
            <span>Tags:</span>
          </span>

          <button
            type="button"
            [attr.aria-pressed]="selectedTags().length === 0"
            (click)="clearTags()"
            class="min-h-[34px] px-3 py-1 rounded-md border text-xs transition-colors"
            [class]="
              selectedTags().length === 0
                ? 'bg-[#E8F3EC] text-[#1B7F4B] border-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] dark:border-[#34D399] font-semibold'
                : 'bg-[#F7F9F8] dark:bg-[#121815] text-[#4B5A52] dark:text-[#A3B3A9] border-[#DDE5E0] dark:border-[#29382F] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
            "
          >
            All
          </button>

          @for (tag of availableTags(); track tag) {
            @let matchCount = getTagMatchCount(tag);
            <button
              type="button"
              [attr.aria-pressed]="isTagSelected(tag)"
              (click)="toggleTag(tag)"
              class="min-h-[34px] px-3 py-1 rounded-md border text-xs transition-colors inline-flex items-center gap-1.5"
              [class]="
                isTagSelected(tag)
                  ? 'bg-[#E8F3EC] text-[#1B7F4B] border-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] dark:border-[#34D399] font-semibold'
                  : matchCount === 0
                    ? 'bg-[#F7F9F8] dark:bg-[#121815] text-[#4B5A52]/60 dark:text-[#A3B3A9]/50 border-[#DDE5E0]/70 dark:border-[#29382F]/70 hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                    : 'bg-[#F7F9F8] dark:bg-[#121815] text-[#4B5A52] dark:text-[#A3B3A9] border-[#DDE5E0] dark:border-[#29382F] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
              "
            >
              <span>{{ tag }}</span>
              <span class="font-mono text-[11px] opacity-75 tabular-nums">{{ matchCount }}</span>
            </button>
          }
        </div>
      </div>

      <!-- TEACHER ALTERNATE ROOM RELOCATION WORKFLOW PANEL -->
      @if (activeRelocationCourse(); as relCourse) {
        <section
          aria-label="Teacher alternate room reservation"
          class="bg-[#E8F3EC]/70 dark:bg-[#1C2E24]/60 border border-[#1B7F4B]/40 dark:border-[#34D399]/40 rounded-[10px] p-5 space-y-4"
        >
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#1B7F4B]/20 dark:border-[#34D399]/20">
            <div>
              <p class="text-xs font-semibold text-[#1B7F4B] dark:text-[#34D399]">
                Reserve alternate room · <span class="font-mono">{{ relCourse.courseCode }}</span> ({{ relCourse.courseTitle }})
              </p>
              <h2 class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                Fixed room <span class="font-mono">{{ getRoomCode(relCourse.constantRoomId) }}</span> is unavailable — choose a replacement
              </h2>
              <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                {{ relCourse.instructorName }} · <span class="font-mono tabular-nums">{{ relCourse.enrolledStudents }}</span> students · <span>{{ crms.formatCourseSchedule12Hour(relCourse.scheduleDays, relCourse.startTime, relCourse.endTime) }}</span>
              </p>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                (click)="autoAssignRelocation(relCourse)"
                class="min-h-[40px] px-3.5 py-2 text-xs font-semibold bg-[#1B7F4B] hover:bg-[#16683D] text-white rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <mat-icon class="!w-4 !h-4 !text-[16px]">bolt</mat-icon>
                <span>Auto-pick best room</span>
              </button>
              <button
                type="button"
                (click)="crms.relocationCourseId.set(null)"
                class="min-h-[40px] px-3 py-2 text-xs font-medium border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE]"
              >
                Close
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label for="rel-date" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                Class session date <span class="text-red-700 dark:text-red-400">*</span>
              </label>
              <input
                id="rel-date"
                type="date"
                [value]="relocationDate()"
                (change)="onRelocationDateChange($event)"
                class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] font-mono text-base sm:text-sm"
              />
            </div>
            <div>
              <label for="rel-reason" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                Note for enrolled students
              </label>
              <input
                id="rel-reason"
                type="text"
                [value]="relocationReason()"
                (input)="onRelocationReasonChange($event)"
                class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-white dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] text-base sm:text-sm"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            @for (rec of relocationRecommendations().slice(0, 3); track rec.room.id) {
              <div
                class="p-4 rounded-lg bg-white dark:bg-[#19221D] border flex flex-col justify-between gap-3"
                [class.border-[#DDE5E0]]="!rec.hasConflict"
                [class.dark:border-[#29382F]]="!rec.hasConflict"
                [class.border-red-700/40]="rec.hasConflict"
                [class.opacity-60]="rec.hasConflict"
              >
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between font-mono text-sm">
                    <span class="font-bold text-[#14201A] dark:text-[#EDF3EE]">
                      {{ rec.room.code }}
                    </span>
                    <span
                      class="text-xs font-semibold"
                      [class]="rec.hasConflict ? 'text-red-700 dark:text-red-400' : 'text-[#1B7F4B] dark:text-[#34D399]'"
                    >
                      {{ rec.hasConflict ? 'Conflict' : rec.fitScore + '% fit' }}
                    </span>
                  </div>
                  <p class="text-sm font-medium text-[#14201A] dark:text-[#EDF3EE]">
                    {{ rec.room.name }} · {{ rec.room.capacity }} seats
                  </p>
                  <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                    {{ rec.hasConflict ? rec.conflictDetails : rec.reasons.join(' · ') }}
                  </p>
                </div>

                <button
                  type="button"
                  [disabled]="rec.hasConflict"
                  (click)="confirmRelocationToRoom(relCourse, rec.room.id, false)"
                  class="w-full min-h-[40px] py-2 px-3 text-xs font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] disabled:opacity-40"
                >
                  {{ rec.hasConflict ? 'Unavailable' : 'Select ' + rec.room.code }}
                </button>
              </div>
            }
          </div>
        </section>
      }

      @if (activeTab() === 'courses') {
      <!-- Master Course Schedule: Clean 4-Column Table -->
      <div class="bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] overflow-hidden">
        @if (sortedAndFilteredCourses().length === 0) {
          <div class="p-10 text-center space-y-2.5">
            <p class="text-base font-semibold text-[#14201A] dark:text-[#EDF3EE]">
              No courses match your active filter
            </p>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9]">
              Try clearing a room tag, searching a different keyword, or switching to All rooms.
            </p>
            <button
              type="button"
              (click)="resetCourseFilters()"
              class="mt-2 min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE]"
            >
              Reset filters
            </button>
          </div>
        } @else {
          <!-- Desktop 4-Column Table -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                <tr>
                  <th class="py-3.5 px-4 font-semibold">Course &amp; class</th>
                  <th class="py-3.5 px-4 font-semibold">Fixed room</th>
                  <th class="py-3.5 px-4 font-semibold">Room status</th>
                  <th class="py-3.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                @for (course of pagedCourses(); track course.id) {
                  @let constRoom = crms.getRoomById(course.constantRoomId);
                  @let relRoom = crms.getRoomById(course.relocatedRoomId);
                  @let isRoomDown = constRoom && constRoom.availabilityState !== 'Operational';
                  <tr
                    tabindex="0"
                    (click)="selectedCourseDetails.set(course)"
                    (keydown.enter)="selectedCourseDetails.set(course)"
                    (keydown.space)="$event.preventDefault(); selectedCourseDetails.set(course)"
                    class="min-h-[64px] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors cursor-pointer"
                  >
                    <td class="py-3.5 px-4 align-middle">
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#34D399] shrink-0">{{ course.courseCode }}</span>
                        <span class="font-semibold text-[#14201A] dark:text-[#EDF3EE] line-clamp-1 max-w-[260px]" [title]="course.courseTitle">{{ course.courseTitle }}</span>
                      </div>
                      <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                        {{ course.instructorName }} · <span>{{ crms.formatCourseSchedule12Hour(course.scheduleDays, course.startTime, course.endTime) }}</span> · <span class="font-mono tabular-nums">{{ course.enrolledStudents }}</span> students
                      </div>
                    </td>

                    <td class="py-3.5 px-4 align-middle">
                      <div class="font-mono text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                        {{ constRoom?.code }}
                      </div>
                      <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] line-clamp-1 max-w-[220px] mt-0.5" [title]="constRoom?.name">
                        {{ constRoom?.name }}
                      </div>
                      @if (constRoom && constRoom.tags.length > 0) {
                        <div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-xs">
                          @for (tag of constRoom.tags; track tag; let last = $last) {
                            <button
                              type="button"
                              (click)="$event.stopPropagation(); toggleTag(tag)"
                              [attr.aria-pressed]="isTagSelected(tag)"
                              [attr.title]="'Filter by ' + tag"
                              class="transition-colors cursor-pointer hover:underline"
                              [class]="
                                isTagSelected(tag)
                                  ? 'text-[#1B7F4B] dark:text-[#34D399] font-semibold underline'
                                  : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                              "
                            >
                              {{ tag }}
                            </button>
                            @if (!last) {
                              <span class="text-[#DDE5E0] dark:text-[#29382F]" aria-hidden="true">·</span>
                            }
                          }
                        </div>
                      }
                    </td>

                    <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                      @if (course.relocatedRoomId && relRoom) {
                        <span class="inline-flex items-center gap-1.5 text-sm text-[#14201A] dark:text-[#EDF3EE]">
                          <mat-icon class="!w-4 !h-4 !text-[18px] text-[#B45309]">swap_horiz</mat-icon>
                          <span>Relocated to <span class="font-mono font-medium">{{ relRoom.code }}</span></span>
                        </span>
                      } @else if (isRoomDown) {
                        <span class="inline-flex items-center gap-1.5 text-sm text-[#14201A] dark:text-[#EDF3EE]">
                          <mat-icon class="!w-4 !h-4 !text-[18px] text-[#B91C1C]">build_circle</mat-icon>
                          <span>Room offline</span>
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1.5 text-sm text-[#14201A] dark:text-[#EDF3EE]">
                          <mat-icon class="!w-4 !h-4 !text-[18px] text-[#1B7F4B]">check_circle</mat-icon>
                          <span>Room ready</span>
                        </span>
                      }
                    </td>

                    <td class="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                      <div class="inline-flex items-center justify-end gap-2">
                        @if (isRoomDown && !course.relocatedRoomId) {
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); openRelocationModal(course)"
                            class="min-h-[36px] px-3 text-xs font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] inline-flex items-center gap-1.5"
                          >
                            <mat-icon class="!w-4 !h-4 !text-[16px]">swap_horiz</mat-icon>
                            <span>Find alternate</span>
                          </button>
                        } @else if (course.relocatedRoomId) {
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); openRelocationModal(course)"
                            class="min-h-[36px] px-3 text-xs font-medium border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE]"
                          >
                            Change
                          </button>
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); crms.clearCourseRelocation(course.id)"
                            class="min-h-[36px] px-2 text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] hover:underline"
                          >
                            Restore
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
            @for (course of pagedCourses(); track course.id) {
              @let constRoom = crms.getRoomById(course.constantRoomId);
              @let relRoom = crms.getRoomById(course.relocatedRoomId);
              @let isRoomDown = constRoom && constRoom.availabilityState !== 'Operational';
              <div
                role="button"
                tabindex="0"
                (click)="selectedCourseDetails.set(course)"
                (keydown.enter)="selectedCourseDetails.set(course)"
                (keydown.space)="$event.preventDefault(); selectedCourseDetails.set(course)"
                class="p-4 space-y-3 cursor-pointer hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors"
              >
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <span class="font-mono font-bold text-xs text-[#1B7F4B] dark:text-[#34D399]">{{ course.courseCode }}</span>
                    <h3 class="text-base font-semibold text-[#14201A] dark:text-[#EDF3EE] leading-snug mt-0.5">{{ course.courseTitle }}</h3>
                    <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                      {{ course.instructorName }} · <span class="font-mono tabular-nums">{{ course.enrolledStudents }}</span> students
                    </p>
                  </div>
                  <div class="shrink-0 text-right">
                    <span class="font-mono font-semibold text-sm text-[#14201A] dark:text-[#EDF3EE]">
                      {{ constRoom?.code }}
                    </span>
                  </div>
                </div>

                @if (constRoom && constRoom.tags.length > 0) {
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    @for (tag of constRoom.tags; track tag; let last = $last) {
                      <button
                        type="button"
                        (click)="$event.stopPropagation(); toggleTag(tag)"
                        [attr.aria-pressed]="isTagSelected(tag)"
                        class="transition-colors hover:underline"
                        [class]="
                          isTagSelected(tag)
                            ? 'text-[#1B7F4B] dark:text-[#34D399] font-semibold underline'
                            : 'text-[#4B5A52] dark:text-[#A3B3A9]'
                        "
                      >
                        {{ tag }}
                      </button>
                      @if (!last) {
                        <span class="text-[#DDE5E0] dark:text-[#29382F]" aria-hidden="true">·</span>
                      }
                    }
                  </div>
                }

                <div class="flex flex-wrap items-center justify-between gap-2 text-xs pt-2.5 border-t border-[#DDE5E0]/70 dark:border-[#29382F]/70">
                  <div class="text-[#4B5A52] dark:text-[#A3B3A9]">
                    {{ crms.formatCourseSchedule12Hour(course.scheduleDays, course.startTime, course.endTime) }}
                  </div>

                  <div>
                    @if (course.relocatedRoomId && relRoom) {
                      <span class="inline-flex items-center gap-1.5 text-xs font-medium text-[#14201A] dark:text-[#EDF3EE]">
                        <mat-icon class="!w-4 !h-4 !text-[16px] text-[#B45309]">swap_horiz</mat-icon>
                        <span>Relocated to <span class="font-mono">{{ relRoom.code }}</span></span>
                      </span>
                    } @else if (isRoomDown) {
                      <span class="inline-flex items-center gap-1.5 text-xs font-medium text-[#14201A] dark:text-[#EDF3EE]">
                        <mat-icon class="!w-4 !h-4 !text-[16px] text-[#B91C1C]">build_circle</mat-icon>
                        <span>Room offline</span>
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1.5 text-xs font-medium text-[#14201A] dark:text-[#EDF3EE]">
                        <mat-icon class="!w-4 !h-4 !text-[16px] text-[#1B7F4B]">check_circle</mat-icon>
                        <span>Room ready</span>
                      </span>
                    }
                  </div>
                </div>

                @if (isRoomDown || course.relocatedRoomId) {
                  <div class="pt-1">
                    @if (isRoomDown && !course.relocatedRoomId) {
                      <button
                        type="button"
                        (click)="$event.stopPropagation(); openRelocationModal(course)"
                        class="w-full min-h-[44px] px-3.5 text-sm font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] inline-flex items-center justify-center gap-1.5"
                      >
                        <mat-icon class="!w-4 !h-4 !text-[18px]">swap_horiz</mat-icon>
                        <span>Find alternate room</span>
                      </button>
                    } @else if (course.relocatedRoomId) {
                      <div class="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          (click)="$event.stopPropagation(); openRelocationModal(course)"
                          class="min-h-[44px] px-3 text-sm font-medium border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center justify-center"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          (click)="$event.stopPropagation(); crms.clearCourseRelocation(course.id)"
                          class="min-h-[44px] px-3 text-sm font-medium border border-[#DDE5E0] dark:border-[#29382F] rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#4B5A52] dark:text-[#A3B3A9] inline-flex items-center justify-center"
                        >
                          Restore
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>

          @if (sortedAndFilteredCourses().length > 10) {
            <div class="p-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-end text-xs">
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  [disabled]="currentPage() <= 1"
                  (click)="currentPage.set(currentPage() - 1)"
                  class="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] disabled:opacity-40"
                >
                  Previous
                </button>
                <span class="font-mono tabular-nums text-[#4B5A52] dark:text-[#A3B3A9] px-1">
                  Page {{ currentPage() }} / {{ totalPages() }}
                </span>
                <button
                  type="button"
                  [disabled]="currentPage() >= totalPages()"
                  (click)="currentPage.set(currentPage() + 1)"
                  class="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          }
        }
      </div>
      } @else {
      <!-- Campus Rooms Directory (All Rooms with Tag Filtering) -->
      <div class="bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] overflow-hidden">
        @if (filteredRooms().length === 0) {
          <div class="p-10 text-center space-y-2.5">
            <p class="text-base font-semibold text-[#14201A] dark:text-[#EDF3EE]">
              No campus rooms match your active filters
            </p>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9]">
              Try removing a selected room tag or clearing your search query.
            </p>
            <button
              type="button"
              (click)="resetCourseFilters()"
              class="mt-2 min-h-[42px] px-4 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE]"
            >
              Reset filters
            </button>
          </div>
        } @else {
          <!-- Desktop 4-Column Campus Rooms Table -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left border-collapse text-sm">
              <thead class="bg-[#F7F9F8] dark:bg-[#121815] border-b border-[#DDE5E0] dark:border-[#29382F] text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                <tr>
                  <th class="py-3.5 px-4 font-semibold">Room &amp; building</th>
                  <th class="py-3.5 px-4 font-semibold">Type &amp; tags</th>
                  <th class="py-3.5 px-4 font-semibold">Capacity &amp; status</th>
                  <th class="py-3.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                @for (room of filteredRooms(); track room.id) {
                  <tr class="min-h-[64px] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors">
                    <td class="py-3.5 px-4 align-middle">
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#34D399]">{{ room.code }}</span>
                        <span class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ room.name }}</span>
                      </div>
                      <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
                        {{ room.building }} · Floor {{ room.floor }}
                      </div>
                    </td>

                    <td class="py-3.5 px-4 align-middle">
                      <div class="text-sm text-[#14201A] dark:text-[#EDF3EE]">
                        {{ room.type }} · <span class="font-mono text-xs tabular-nums">₱{{ room.hourlyCostPhp | number }}/hr</span>
                      </div>
                      @if (room.tags.length > 0) {
                        <div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-xs">
                          @for (tag of room.tags; track tag; let last = $last) {
                            <button
                              type="button"
                              (click)="toggleTag(tag)"
                              [attr.aria-pressed]="isTagSelected(tag)"
                              [attr.title]="'Filter by ' + tag"
                              class="transition-colors cursor-pointer hover:underline"
                              [class]="
                                isTagSelected(tag)
                                  ? 'text-[#1B7F4B] dark:text-[#34D399] font-semibold underline'
                                  : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                              "
                            >
                              {{ tag }}
                            </button>
                            @if (!last) {
                              <span class="text-[#DDE5E0] dark:text-[#29382F]" aria-hidden="true">·</span>
                            }
                          }
                        </div>
                      }
                    </td>

                    <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                      <div class="font-mono text-sm tabular-nums text-[#14201A] dark:text-[#EDF3EE]">
                        {{ room.occupancyCount }}/{{ room.capacity }} seats
                      </div>
                      <div class="mt-1">
                        @if (room.availabilityState === 'Operational') {
                          <span class="inline-flex items-center gap-1.5 text-xs text-[#14201A] dark:text-[#EDF3EE]">
                            <mat-icon class="!w-4 !h-4 !text-[16px] text-[#1B7F4B]">check_circle</mat-icon>
                            <span>Operational</span>
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1.5 text-xs text-[#14201A] dark:text-[#EDF3EE]">
                            <mat-icon class="!w-4 !h-4 !text-[16px] text-[#B91C1C]">build_circle</mat-icon>
                            <span>Under maintenance</span>
                          </span>
                        }
                      </div>
                    </td>

                    <td class="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                      <div class="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          (click)="openRoomOnFloorplan(room)"
                          class="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] inline-flex items-center gap-1.5"
                        >
                          <mat-icon class="!w-4 !h-4 !text-[16px]">map</mat-icon>
                          <span>Floorplan</span>
                        </button>
                        @if (room.availabilityState === 'Operational') {
                          <button
                            type="button"
                            (click)="reserveRoom(room)"
                            class="min-h-[36px] px-3.5 text-xs font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white inline-flex items-center gap-1.5 transition-colors"
                          >
                            <mat-icon class="!w-4 !h-4 !text-[16px]">event_available</mat-icon>
                            <span>Reserve</span>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Mobile Campus Rooms Card List -->
          <div class="block md:hidden divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
            @for (room of filteredRooms(); track room.id) {
              <div class="p-4 space-y-3">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="font-mono font-bold text-xs text-[#1B7F4B] dark:text-[#34D399]">{{ room.code }}</div>
                    <h3 class="text-base font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">{{ room.name }}</h3>
                    <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                      {{ room.building }} · Floor {{ room.floor }} · {{ room.type }}
                    </p>
                  </div>
                  <span class="font-mono text-xs font-semibold tabular-nums text-[#14201A] dark:text-[#EDF3EE] shrink-0">
                    {{ room.capacity }} seats
                  </span>
                </div>

                @if (room.tags.length > 0) {
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    @for (tag of room.tags; track tag; let last = $last) {
                      <button
                        type="button"
                        (click)="toggleTag(tag)"
                        [attr.aria-pressed]="isTagSelected(tag)"
                        class="transition-colors hover:underline"
                        [class]="
                          isTagSelected(tag)
                            ? 'text-[#1B7F4B] dark:text-[#34D399] font-semibold underline'
                            : 'text-[#4B5A52] dark:text-[#A3B3A9]'
                        "
                      >
                        {{ tag }}
                      </button>
                      @if (!last) {
                        <span class="text-[#DDE5E0] dark:text-[#29382F]" aria-hidden="true">·</span>
                      }
                    }
                  </div>
                }

                <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-[#DDE5E0]/70 dark:border-[#29382F]/70 text-xs">
                  @if (room.availabilityState === 'Operational') {
                    <span class="inline-flex items-center gap-1.5 font-medium text-[#14201A] dark:text-[#EDF3EE]">
                      <mat-icon class="!w-4 !h-4 !text-[16px] text-[#1B7F4B]">check_circle</mat-icon>
                      <span>Operational</span>
                    </span>
                  } @else {
                    <span class="inline-flex items-center gap-1.5 font-medium text-[#14201A] dark:text-[#EDF3EE]">
                      <mat-icon class="!w-4 !h-4 !text-[16px] text-[#B91C1C]">build_circle</mat-icon>
                      <span>Under maintenance</span>
                    </span>
                  }
                  <span class="font-mono tabular-nums text-[#4B5A52] dark:text-[#A3B3A9]">
                    ₱{{ room.hourlyCostPhp | number }}/hr
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    (click)="openRoomOnFloorplan(room)"
                    class="min-h-[44px] px-3 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] inline-flex items-center justify-center gap-1.5"
                    [class.col-span-2]="room.availabilityState !== 'Operational'"
                  >
                    <mat-icon class="!w-4 !h-4 !text-[18px]">map</mat-icon>
                    <span>Floorplan</span>
                  </button>
                  @if (room.availabilityState === 'Operational') {
                    <button
                      type="button"
                      (click)="reserveRoom(room)"
                      class="min-h-[44px] px-3 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <mat-icon class="!w-4 !h-4 !text-[18px]">event_available</mat-icon>
                      <span>Reserve</span>
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
      }

      <!-- ============================================================== -->
      <!-- SLIDE-OVER RIGHT DRAWER: ASSIGN FIXED ROOM (Task-First Layout) -->
      <!-- ============================================================== -->
      @if (assignDrawerOpen()) {
        <div class="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="assign-drawer-title">
          <button
            type="button"
            aria-label="Close drawer"
            (click)="assignDrawerOpen.set(false)"
            class="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity w-full h-full cursor-default"
          ></button>

          <div class="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:pl-10 max-w-full flex w-full sm:w-auto max-h-[92dvh] sm:max-h-full">
            <form
              [formGroup]="termCourseForm"
              (ngSubmit)="submitNewTermCourse()"
              class="w-full sm:w-screen sm:max-w-md bg-white dark:bg-[#19221D] border-t sm:border-t-0 sm:border-l border-[#DDE5E0] dark:border-[#29382F] rounded-t-2xl sm:rounded-none shadow-2xl flex flex-col max-h-[92dvh] sm:h-full"
            >
              <div class="px-5 pt-3 pb-4 sm:pt-5 border-b border-[#DDE5E0] dark:border-[#29382F] shrink-0">
                <div class="w-10 h-1.5 rounded-full bg-[#CBD5D0] dark:bg-[#3A4D42] mx-auto mb-3 sm:hidden" aria-hidden="true"></div>
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h2 id="assign-drawer-title" class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE]">
                      Assign fixed room for course
                    </h2>
                    <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                      Lock a standard campus room for {{ crms.currentTerm() }}.
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="assignDrawerOpen.set(false)"
                    aria-label="Close drawer"
                    class="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#4B5A52] dark:text-[#A3B3A9]"
                  >
                    <mat-icon class="!w-5 !h-5 !text-[20px]">close</mat-icon>
                  </button>
                </div>
              </div>

              <div class="p-5 space-y-4 overflow-y-auto flex-1 text-sm">
                @if (courseFormError()) {
                  <div role="alert" class="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-700/40 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
                    <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">error_outline</mat-icon>
                    <span>{{ courseFormError() }}</span>
                  </div>
                }

                @if (liveTermCourseConflict(); as conflictMsg) {
                  <div role="status" class="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-700/40 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                    <mat-icon class="!w-4 !h-4 !text-[16px] shrink-0 mt-0.5">warning_amber</mat-icon>
                    <span>{{ conflictMsg }}</span>
                  </div>
                }

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label for="tc-code" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Course code <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="tc-code"
                      type="text"
                      formControlName="courseCode"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                    />
                    @if (termCourseForm.controls.courseCode.invalid && termCourseForm.controls.courseCode.touched) {
                      <p class="text-xs text-red-700 dark:text-red-400 mt-1">Course code is required.</p>
                    }
                  </div>
                  <div>
                    <label for="tc-size" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Students <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="tc-size"
                      type="number"
                      formControlName="enrolledStudents"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono tabular-nums text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                    />
                    @if (termCourseForm.controls.enrolledStudents.invalid && termCourseForm.controls.enrolledStudents.touched) {
                      <p class="text-xs text-red-700 dark:text-red-400 mt-1">Minimum 5 students.</p>
                    }
                  </div>
                </div>

                <div>
                  <label for="tc-title" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                    Course title <span class="text-red-700 dark:text-red-400">*</span>
                  </label>
                  <input
                    id="tc-title"
                    type="text"
                    formControlName="courseTitle"
                    class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                  />
                  @if (termCourseForm.controls.courseTitle.invalid && termCourseForm.controls.courseTitle.touched) {
                    <p class="text-xs text-red-700 dark:text-red-400 mt-1">Course title is required.</p>
                  }
                </div>

                <div>
                  <label for="tc-inst" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                    Instructor <span class="text-red-700 dark:text-red-400">*</span>
                  </label>
                  <input
                    id="tc-inst"
                    type="text"
                    formControlName="instructorName"
                    class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                  />
                  @if (termCourseForm.controls.instructorName.invalid && termCourseForm.controls.instructorName.touched) {
                    <p class="text-xs text-red-700 dark:text-red-400 mt-1">Instructor name is required.</p>
                  }
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label for="tc-days" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Days <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <select
                      id="tc-days"
                      formControlName="scheduleDays"
                      class="w-full min-h-[44px] sm:min-h-[40px] px-2.5 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                    >
                      <option value="MWF">MWF</option>
                      <option value="TTh">TTh</option>
                      <option value="Sat">Sat</option>
                    </select>
                  </div>
                  <div>
                    <label for="tc-start" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      Start <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="tc-start"
                      type="time"
                      formControlName="startTime"
                      class="w-full min-w-[115px] min-h-[44px] sm:min-h-[40px] px-2.5 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                    />
                  </div>
                  <div>
                    <label for="tc-end" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                      End <span class="text-red-700 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="tc-end"
                      type="time"
                      formControlName="endTime"
                      class="w-full min-w-[115px] min-h-[44px] sm:min-h-[40px] px-2.5 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] font-mono text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                    />
                  </div>
                </div>

                <div>
                  <label for="tc-room" class="block text-xs font-semibold text-[#14201A] dark:text-[#EDF3EE] mb-1.5">
                    Fixed room <span class="text-red-700 dark:text-red-400">*</span>
                  </label>
                  <select
                    id="tc-room"
                    formControlName="constantRoomId"
                    class="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] text-base sm:text-sm text-[#14201A] dark:text-[#EDF3EE] focus:outline-none focus:ring-2 focus:ring-[#1B7F4B]/30"
                  >
                    @for (rm of crms.rooms(); track rm.id) {
                      <option [value]="rm.id">
                        {{ rm.code }} · {{ rm.name }} ({{ rm.capacity }} seats)
                      </option>
                    }
                  </select>
                </div>
              </div>

              <div class="px-5 py-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] flex items-center justify-end gap-2.5 bg-white dark:bg-[#19221D] shrink-0">
                <button
                  type="button"
                  (click)="assignDrawerOpen.set(false)"
                  class="min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  [disabled]="!!liveTermCourseConflict()"
                  class="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] disabled:opacity-40 text-white transition-colors"
                >
                  Save fixed room
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Course Details Modal / Drawer when a row is clicked -->
      @if (selectedCourseDetails(); as course) {
        @let r = crms.getRoomById(course.constantRoomId);
        @let rel = crms.getRoomById(course.relocatedRoomId);
        <div class="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="details-drawer-title">
          <button
            type="button"
            aria-label="Close details"
            (click)="selectedCourseDetails.set(null)"
            class="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity w-full h-full cursor-default"
          ></button>

          <div class="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:pl-10 max-w-full flex w-full sm:w-auto max-h-[90dvh] sm:max-h-full">
            <div class="w-full sm:w-screen sm:max-w-md bg-white dark:bg-[#19221D] border-t sm:border-t-0 sm:border-l border-[#DDE5E0] dark:border-[#29382F] rounded-t-2xl sm:rounded-none shadow-2xl flex flex-col max-h-[90dvh] sm:h-full">
              <div class="px-5 pt-3 pb-4 sm:pt-5 border-b border-[#DDE5E0] dark:border-[#29382F] shrink-0">
                <div class="w-10 h-1.5 rounded-full bg-[#CBD5D0] dark:bg-[#3A4D42] mx-auto mb-3 sm:hidden" aria-hidden="true"></div>
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <span class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#34D399]">
                      {{ course.courseCode }}
                    </span>
                    <h2 id="details-drawer-title" class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                      {{ course.courseTitle }}
                    </h2>
                  </div>
                  <button
                    type="button"
                    (click)="selectedCourseDetails.set(null)"
                    aria-label="Close details"
                    class="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#4B5A52] dark:text-[#A3B3A9]"
                  >
                    <mat-icon class="!w-5 !h-5 !text-[20px]">close</mat-icon>
                  </button>
                </div>
              </div>

              <div class="p-5 space-y-3.5 overflow-y-auto flex-1 text-sm">
                <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                  <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Assigned instructor</span>
                  <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">{{ course.instructorName }}</div>
                  <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">{{ course.department }}</div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Weekly schedule</span>
                    <div class="font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                      {{ course.scheduleDays }}
                    </div>
                    <div class="font-mono text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      {{ crms.formatTimeRange12Hour(course.startTime + '-' + course.endTime) }}
                    </div>
                  </div>

                  <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-1">
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Class size</span>
                    <div class="font-mono text-base font-bold text-[#14201A] dark:text-[#EDF3EE] tabular-nums">
                      {{ course.enrolledStudents }}
                    </div>
                    <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Enrolled students</div>
                  </div>
                </div>

                <div class="p-3.5 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F] space-y-2">
                  <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">Fixed room status</span>
                  <div class="flex items-center justify-between font-mono">
                    <span class="font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ r?.code }}</span>
                    <span class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">{{ r?.capacity }} seats</span>
                  </div>
                  <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9]">{{ r?.name }}</div>
                  @if (r && r.tags.length > 0) {
                    <div class="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs">
                      @for (tag of r.tags; track tag; let last = $last) {
                        <button
                          type="button"
                          (click)="toggleTag(tag); selectedCourseDetails.set(null)"
                          [attr.aria-pressed]="isTagSelected(tag)"
                          class="transition-colors cursor-pointer hover:underline"
                          [class]="
                            isTagSelected(tag)
                              ? 'text-[#1B7F4B] dark:text-[#34D399] font-semibold underline'
                              : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                          "
                        >
                          {{ tag }}
                        </button>
                        @if (!last) {
                          <span class="text-[#DDE5E0] dark:text-[#29382F]" aria-hidden="true">·</span>
                        }
                      }
                    </div>
                  }

                  @if (r?.availabilityState !== 'Operational') {
                    <div class="mt-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-300 flex items-center justify-between gap-2">
                      <span class="font-medium">Room under maintenance</span>
                      <button
                        type="button"
                        (click)="selectedCourseDetails.set(null); openRelocationModal(course)"
                        class="min-h-[34px] px-3 py-1 text-xs font-semibold bg-red-700 hover:bg-red-800 text-white rounded-md shrink-0"
                      >
                        Reserve alternate
                      </button>
                    </div>
                  } @else if (course.relocatedRoomId && rel) {
                    <div class="mt-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
                      <span>Relocated to <span class="font-mono font-bold">{{ rel.code }}</span></span>
                    </div>
                  }
                </div>
              </div>

              <div class="px-5 py-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] shrink-0">
                <button
                  type="button"
                  (click)="selectedCourseDetails.set(null)"
                  class="w-full min-h-[44px] py-2 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-sm font-medium text-[#14201A] dark:text-[#EDF3EE]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class RoomsCoursesView {
  readonly crms = inject(CrmsService);
  private readonly fb = inject(FormBuilder);

  readonly activeTab = signal<'courses' | 'rooms'>('courses');
  readonly assignDrawerOpen = signal<boolean>(false);
  readonly selectedCourseDetails = signal<TermCourseAssignment | null>(null);

  readonly courseSearch = signal<string>('');
  readonly daysFilter = signal<string>('ALL');
  readonly selectedTags = signal<string[]>([]);
  readonly sortField = signal<'courseCode' | 'enrolledStudents'>('courseCode');
  readonly sortAsc = signal<boolean>(true);
  readonly currentPage = signal<number>(1);
  readonly pageSize = 6;

  readonly hasActiveFilters = computed(
    () =>
      this.daysFilter() !== 'ALL' ||
      this.courseSearch().trim().length > 0 ||
      this.selectedTags().length > 0
  );

  readonly availableTags = computed(() => {
    const priorityOrder = ['Lab', 'Quiet', 'Collaborative'];
    const tagSet = new Set<string>();
    for (const room of this.crms.rooms()) {
      for (const tag of room.tags) {
        tagSet.add(tag);
      }
    }
    const prioritized = priorityOrder.filter((t) => tagSet.has(t));
    const remaining = Array.from(tagSet)
      .filter((t) => !priorityOrder.includes(t))
      .sort((a, b) => a.localeCompare(b));
    return [...prioritized, ...remaining];
  });

  readonly courseFormError = signal<string>('');

  readonly relocationDate = signal<string>('2026-11-04');
  readonly relocationReason = signal<string>(
    'Fixed room is under maintenance; class moved to alternate room'
  );

  readonly termCourseDraft = signal({
    scheduleDays: 'TTh' as 'MWF' | 'TTh' | 'Sat',
    startTime: '10:30',
    endTime: '12:00',
    constantRoomId: 'RM-102',
  });

  readonly termCourseForm = this.fb.nonNullable.group({
    courseCode: ['IT-208', Validators.required],
    courseTitle: ['Enterprise Network Administration', Validators.required],
    department: ['College of Computing & Engineering', Validators.required],
    instructorName: ['Engr. Arnel Panganiban', Validators.required],
    enrolledStudents: [35, [Validators.required, Validators.min(5)]],
    scheduleDays: ['TTh' as 'MWF' | 'TTh' | 'Sat', Validators.required],
    startTime: ['10:30', Validators.required],
    endTime: ['12:00', Validators.required],
    constantRoomId: ['RM-102', Validators.required],
  });

  constructor() {
    this.termCourseForm.valueChanges.subscribe((val) => {
      this.termCourseDraft.set({
        scheduleDays: (val.scheduleDays as 'MWF' | 'TTh' | 'Sat') || 'TTh',
        startTime: val.startTime || '10:30',
        endTime: val.endTime || '12:00',
        constantRoomId: val.constantRoomId || 'RM-102',
      });
    });

    effect(() => {
      const focusId = this.crms.focusedCourseId();
      if (!focusId) return;
      const target = this.crms.termCourses().find((c) => c.id === focusId);
      if (target) {
        this.selectedCourseDetails.set(target);
      }
      this.crms.focusedCourseId.set(null);
    });

    effect(() => {
      const initialTab = this.crms.roomsInitialTab();
      const initialTags = this.crms.roomsInitialTags();
      if (initialTab) {
        this.activeTab.set(initialTab);
        this.currentPage.set(1);
        this.crms.roomsInitialTab.set(null);
      }
      if (initialTags !== null) {
        this.selectedTags.set(initialTags);
        this.currentPage.set(1);
        this.crms.roomsInitialTags.set(null);
      }
    });
  }

  onEscape(): void {
    this.selectedCourseDetails.set(null);
    this.assignDrawerOpen.set(false);
  }

  readonly liveTermCourseConflict = computed(() => {
    const draft = this.termCourseDraft();
    if (draft.startTime >= draft.endTime) {
      return 'End time must be later than start time.';
    }
    const conflict = this.crms.termCourses().find(
      (other) =>
        other.constantRoomId === draft.constantRoomId &&
        other.scheduleDays === draft.scheduleDays &&
        this.crms.timesOverlap(draft.startTime, draft.endTime, other.startTime, other.endTime)
    );
    if (conflict) {
      const rm = this.crms.getRoomById(draft.constantRoomId);
      return `Double-booking conflict: ${rm?.code || draft.constantRoomId} is already assigned to ${conflict.courseCode} on ${this.crms.formatCourseSchedule12Hour(conflict.scheduleDays, conflict.startTime, conflict.endTime)}.`;
    }
    return null;
  });

  readonly filteredRooms = computed(() => {
    const q = this.courseSearch().trim().toLowerCase();
    const activeTags = this.selectedTags();

    return this.crms.rooms().filter((room) => {
      if (activeTags.length > 0 && !activeTags.every((t) => room.tags.includes(t))) {
        return false;
      }
      if (!q) return true;
      return (
        room.code.toLowerCase().includes(q) ||
        room.name.toLowerCase().includes(q) ||
        room.building.toLowerCase().includes(q) ||
        room.type.toLowerCase().includes(q) ||
        room.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  });

  readonly sortedAndFilteredCourses = computed(() => {
    const q = this.courseSearch().trim().toLowerCase();
    const dFilter = this.daysFilter();
    const activeTags = this.selectedTags();
    const field = this.sortField();
    const asc = this.sortAsc();

    const filtered = this.crms.termCourses().filter((c) => {
      if (dFilter !== 'ALL' && c.scheduleDays !== dFilter) return false;
      const constRoom = this.crms.getRoomById(c.constantRoomId);
      const relRoom = this.crms.getRoomById(c.relocatedRoomId);

      if (activeTags.length > 0) {
        const matchesConst =
          !!constRoom && activeTags.every((t) => constRoom.tags.includes(t));
        const matchesRel =
          !!relRoom && activeTags.every((t) => relRoom.tags.includes(t));
        if (!matchesConst && !matchesRel) return false;
      }

      if (!q) return true;
      return (
        c.courseCode.toLowerCase().includes(q) ||
        c.courseTitle.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q) ||
        (!!constRoom &&
          (constRoom.code.toLowerCase().includes(q) ||
            constRoom.name.toLowerCase().includes(q) ||
            constRoom.tags.some((t) => t.toLowerCase().includes(q)))) ||
        (!!relRoom &&
          (relRoom.code.toLowerCase().includes(q) ||
            relRoom.tags.some((t) => t.toLowerCase().includes(q))))
      );
    });

    return [...filtered].sort((a, b) => {
      if (field === 'enrolledStudents') {
        return asc ? a.enrolledStudents - b.enrolledStudents : b.enrolledStudents - a.enrolledStudents;
      }
      return asc
        ? a.courseCode.localeCompare(b.courseCode)
        : b.courseCode.localeCompare(a.courseCode);
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.sortedAndFilteredCourses().length / this.pageSize))
  );

  readonly pagedCourses = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.sortedAndFilteredCourses().slice(start, start + this.pageSize);
  });

  readonly activeRelocationCourse = computed(() => {
    const id = this.crms.relocationCourseId();
    if (!id) return null;
    return this.crms.termCourses().find((c) => c.id === id) || null;
  });

  readonly relocationRecommendations = computed(() => {
    const course = this.activeRelocationCourse();
    if (!course) return [];
    return this.crms.getSmartRecommendations({
      attendees: course.enrolledStudents,
      date: this.relocationDate(),
      startTime: course.startTime,
      endTime: course.endTime,
      requiredEquipment: course.requiredEquipment,
      ignoreCourseId: course.id,
      excludeRoomId: course.constantRoomId,
    });
  });

  getRoomCode(roomId: string): string {
    return this.crms.getRoomById(roomId)?.code || roomId;
  }

  onCourseSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.courseSearch.set(input.value);
    this.currentPage.set(1);
  }

  onDaysFilterChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.daysFilter.set(select.value);
    this.currentPage.set(1);
  }

  isTagSelected(tag: string): boolean {
    return this.selectedTags().includes(tag);
  }

  toggleTag(tag: string): void {
    this.selectedTags.update((tags) =>
      tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]
    );
    this.currentPage.set(1);
  }

  clearTags(): void {
    this.selectedTags.set([]);
    this.currentPage.set(1);
  }

  getTagMatchCount(tag: string): number {
    const q = this.courseSearch().trim().toLowerCase();
    const currentTags = this.selectedTags();
    const candidateTags = currentTags.includes(tag)
      ? currentTags
      : [...currentTags, tag];

    if (this.activeTab() === 'rooms') {
      return this.crms.rooms().filter((room) => {
        if (!candidateTags.every((t) => room.tags.includes(t))) return false;
        if (!q) return true;
        return (
          room.code.toLowerCase().includes(q) ||
          room.name.toLowerCase().includes(q) ||
          room.building.toLowerCase().includes(q) ||
          room.type.toLowerCase().includes(q) ||
          room.tags.some((t) => t.toLowerCase().includes(q))
        );
      }).length;
    }

    const dFilter = this.daysFilter();
    return this.crms.termCourses().filter((course) => {
      if (dFilter !== 'ALL' && course.scheduleDays !== dFilter) return false;
      const constRoom = this.crms.getRoomById(course.constantRoomId);
      const relRoom = this.crms.getRoomById(course.relocatedRoomId);
      const matchesConst =
        !!constRoom && candidateTags.every((t) => constRoom.tags.includes(t));
      const matchesRel =
        !!relRoom && candidateTags.every((t) => relRoom.tags.includes(t));
      if (!matchesConst && !matchesRel) return false;
      if (!q) return true;
      return (
        course.courseCode.toLowerCase().includes(q) ||
        course.courseTitle.toLowerCase().includes(q) ||
        course.instructorName.toLowerCase().includes(q) ||
        (!!constRoom &&
          (constRoom.code.toLowerCase().includes(q) ||
            constRoom.name.toLowerCase().includes(q) ||
            constRoom.tags.some((t) => t.toLowerCase().includes(q)))) ||
        (!!relRoom &&
          (relRoom.code.toLowerCase().includes(q) ||
            relRoom.tags.some((t) => t.toLowerCase().includes(q))))
      );
    }).length;
  }

  openRoomOnFloorplan(room: FacilityRoom): void {
    this.crms.selectedBuilding.set(room.building);
    this.crms.selectedFloor.set('all');
    this.crms.selectedRoomId.set(room.id);
    this.crms.setModule('digital-twin');
  }

  reserveRoom(room: FacilityRoom): void {
    this.crms.openQuickBookForRoom(room.id);
  }

  resetCourseFilters(): void {
    this.courseSearch.set('');
    this.daysFilter.set('ALL');
    this.selectedTags.set([]);
    this.currentPage.set(1);
  }

  openRelocationModal(course: TermCourseAssignment): void {
    this.crms.relocationCourseId.set(course.id);
  }

  openEditRoomDrawer(course: TermCourseAssignment): void {
    this.termCourseForm.patchValue({
      courseCode: course.courseCode,
      courseTitle: course.courseTitle,
      instructorName: course.instructorName,
      department: course.department,
      enrolledStudents: course.enrolledStudents,
      scheduleDays: course.scheduleDays,
      startTime: course.startTime,
      endTime: course.endTime,
      constantRoomId: course.constantRoomId,
    });
    this.assignDrawerOpen.set(true);
  }

  onRelocationDateChange(event: Event): void {
    this.relocationDate.set((event.target as HTMLInputElement).value);
  }

  onRelocationReasonChange(event: Event): void {
    this.relocationReason.set((event.target as HTMLInputElement).value);
  }

  confirmRelocationToRoom(
    course: TermCourseAssignment,
    targetRoomId: string,
    autoAssigned: boolean
  ): void {
    const res = this.crms.relocateCourseSession(
      course.id,
      targetRoomId,
      this.relocationDate(),
      this.relocationReason(),
      autoAssigned
    );
    if (!res.ok) {
      this.crms.pushToast('Relocation conflict', res.message, 'error');
    }
  }

  autoAssignRelocation(course: TermCourseAssignment): void {
    const best = this.relocationRecommendations().find((r) => !r.hasConflict);
    if (!best) {
      this.crms.pushToast(
        'No conflict-free room available',
        'Select a different session date to find an open room.',
        'error'
      );
      return;
    }
    this.confirmRelocationToRoom(course, best.room.id, true);
  }

  submitNewTermCourse(): void {
    this.courseFormError.set('');
    this.termCourseForm.markAllAsTouched();
    if (this.termCourseForm.invalid) {
      this.courseFormError.set('Complete all required course fields before submitting.');
      return;
    }
    const raw = this.termCourseForm.getRawValue();
    const res = this.crms.addTermCourseAssignment({
      ...raw,
      requiredEquipment: ['4K Laser Projector', 'Interactive Smartboard'],
    });
    if (!res.ok) {
      this.courseFormError.set(res.message);
      this.crms.pushToast('Fixed room conflict', res.message, 'error');
    } else {
      this.assignDrawerOpen.set(false);
      this.termCourseForm.patchValue({
        courseCode: 'CS-' + Math.floor(200 + Math.random() * 299),
        courseTitle: '',
      });
      this.crms.pushToast('Room assigned', `Fixed room locked for ${raw.courseCode}.`, 'success');
    }
  }
}
