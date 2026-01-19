import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PublicEventStandsComponent } from './public-event-stands.component';

describe('PublicEventStandsComponent', () => {
  let component: PublicEventStandsComponent;
  let fixture: ComponentFixture<PublicEventStandsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicEventStandsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PublicEventStandsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
