import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SharedChecklist } from './shared-checklist.component';

describe('SharedChecklist', () => {
  let component: SharedChecklist;
  let fixture: ComponentFixture<SharedChecklist>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SharedChecklist]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SharedChecklist);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
