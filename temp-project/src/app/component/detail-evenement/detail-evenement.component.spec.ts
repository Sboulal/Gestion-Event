import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailEvenementComponent } from './detail-evenement.component';

describe('DetailEvenement', () => {
  let component: DetailEvenementComponent;
  let fixture: ComponentFixture<DetailEvenementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailEvenementComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetailEvenementComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
