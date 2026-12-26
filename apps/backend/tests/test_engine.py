from datetime import date

import pytest
from pytest import approx

from app.financial_engine.engine import (
    CASHFLOW_SIGN_MESSAGE,
    RATE_FAILURE_MESSAGE,
    CalculationError,
    goal_sip,
    irr,
    ppf,
    sip_vs_lumpsum,
    standard_sip,
    step_up_sip,
    swp,
    xirr,
)


def test_standard_sip_generates_schedule():
    result = standard_sip(10000, 12, 10)
    assert result["result"]["future_value"] > 2_300_000
    assert len(result["schedule"]) == 120


def test_goal_sip_required_amount_is_positive():
    result = goal_sip(2_500_000, 12, 10)
    assert result["result"]["monthly_sip_required"] > 0


def test_step_up_sip_supports_fixed_amount_mode():
    result = step_up_sip(10000, 12, 3, 0, "fixed_amount", 1000)

    assert result["result"]["final_monthly_sip"] == 12000
    assert result["result"]["total_investment"] == 396000
    assert result["result"]["extra_gain_vs_flat_sip"] > 0
    assert result["schedule"][1]["monthly_sip"] == 11000
    assert result["schedule"][2]["annual_investment"] == 144000


def test_ppf_uses_yearly_compounding_schedule():
    result = ppf(150000, 7.1, 15)
    assert result["calculator"] == "ppf"
    assert result["result"]["maturity_value"] == approx(4_068_209.857, rel=1e-6)
    assert result["result"]["total_investment"] == 2_250_000
    assert len(result["schedule"]) == 15


def test_swp_stops_at_zero_when_withdrawals_exhaust_corpus():
    result = swp(100000, 10000, 0, 1)
    assert result["result"]["corpus_remaining"] == 0
    assert result["schedule"][-1]["value"] == 0


def test_irr_solves_periodic_cashflows():
    result = irr([-100000, 30000, 35000, 40000])
    assert result["calculator"] == "irr"
    assert result["result"]["rate"] == approx(2.3647, abs=0.0001)


def test_xirr_uses_the_dates_of_irregular_cashflows():
    result = xirr(
        [
            (date(2022, 4, 1), -100000),
            (date(2024, 1, 22), 30000),
            (date(2023, 7, 10), 25000),
            (date(2024, 9, 5), 35000),
            (date(2025, 3, 18), 40000),
        ]
    )
    assert result["calculator"] == "xirr"
    assert result["result"]["rate"] == approx(12.6262, abs=0.0001)
    assert result["schedule"][1] == {"date": "10-07-2023", "cashflow": 25000}


def test_xirr_solves_losses_and_needs_two_dates():
    loss = xirr([(date(2020, 1, 1), -100000), (date(2021, 7, 1), 20000), (date(2023, 1, 1), 30000)])
    assert loss["result"]["rate"] == approx(-24.4300, abs=0.0001)
    with pytest.raises(CalculationError, match="two different dates"):
        xirr([(date(2024, 1, 1), -100), (date(2024, 1, 1), 110)])


def test_step_up_sip_shows_extra_investment_apart_from_extra_gain():
    result = step_up_sip(10000, 12, 10, 10)["result"]
    assert result["extra_invested_vs_flat_sip"] == approx(712490.95, abs=0.01)
    assert result["extra_gain_vs_flat_sip"] == approx(338444.55, abs=0.01)


def test_sip_vs_lumpsum_reports_a_neutral_difference():
    result = sip_vs_lumpsum(10000, 500000, 12, 10)
    assert result["result"]["illustrated_difference"] == approx(770466.66, abs=0.01)
    assert "recommendation" not in result["result"]
    assert len(result["schedule"]) == 130


def test_rate_calculators_reject_invalid_cashflow_signs_and_counts():
    with pytest.raises(CalculationError, match=CASHFLOW_SIGN_MESSAGE):
        irr([100, 200, 300])

    with pytest.raises(CalculationError, match=CASHFLOW_SIGN_MESSAGE):
        xirr([(date(2023, 1, 1), -100), (date(2024, 1, 1), -200)])

    with pytest.raises(CalculationError, match="Enter at least two valid cashflow entries."):
        irr([-100])


def test_rate_calculators_reject_non_convergent_or_invalid_results():
    with pytest.raises(CalculationError, match=RATE_FAILURE_MESSAGE):
        xirr([(date(2023, 1, 1), -100), (date(2024, 1, 1), 0.000001)])
