import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormStand } from './form-stand.component';

describe('FormStand', () => {
  let component: FormStand;
  let fixture: ComponentFixture<FormStand>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormStand]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormStand);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
