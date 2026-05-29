#![cfg_attr(not(feature = "std"), no_std, no_main)]

#[ink::contract]
mod world_cup_tri_market {
    use ink::prelude::string::String;
    use ink::storage::Mapping;

    #[derive(Debug, Clone, Copy, PartialEq, Eq, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub enum Outcome {
        TeamA,
        Draw,
        TeamB,
        Void,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Eq, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub enum MarketStatus {
        Open,
        Closed,
        Resolved,
        Voided,
    }

    #[derive(Debug, Clone, PartialEq, Eq, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub struct Market {
        pub id: u32,
        pub match_id: String,
        pub team_a: String,
        pub team_b: String,
        pub kickoff: u64,
        pub close_time: u64,
        pub status: MarketStatus,
        pub resolved_outcome: Outcome,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Eq, Default, scale::Encode, scale::Decode)]
    #[cfg_attr(feature = "std", derive(scale_info::TypeInfo, ink::storage::traits::StorageLayout))]
    pub struct Pools {
        pub team_a: Balance,
        pub draw: Balance,
        pub team_b: Balance,
        pub total: Balance,
    }

    type PositionKey = (u32, AccountId, Outcome);

    #[ink(storage)]
    pub struct WorldCupTriMarket {
        owner: AccountId,
        next_market_id: u32,
        markets: Mapping<u32, Market>,
        pools: Mapping<u32, Pools>,
        positions: Mapping<PositionKey, Balance>,
    }

    impl Default for WorldCupTriMarket {
        fn default() -> Self {
            Self::new()
        }
    }

    impl WorldCupTriMarket {
        #[ink(constructor)]
        pub fn new() -> Self {
            Self {
                owner: Self::env().caller(),
                next_market_id: 1,
                markets: Mapping::default(),
                pools: Mapping::default(),
                positions: Mapping::default(),
            }
        }

        #[ink(message)]
        pub fn create_market(
            &mut self,
            match_id: String,
            team_a: String,
            team_b: String,
            kickoff: u64,
            close_time: u64,
        ) -> u32 {
            assert_eq!(self.env().caller(), self.owner);
            assert!(close_time <= kickoff);

            let id = self.next_market_id;
            self.next_market_id = self.next_market_id.checked_add(1).expect("market id overflow");
            let market = Market {
                id,
                match_id,
                team_a,
                team_b,
                kickoff,
                close_time,
                status: MarketStatus::Open,
                resolved_outcome: Outcome::Void,
            };

            self.markets.insert(id, &market);
            self.pools.insert(id, &Pools::default());
            id
        }

        #[ink(message, payable)]
        pub fn support(&mut self, market_id: u32, outcome: Outcome) {
            assert!(matches!(outcome, Outcome::TeamA | Outcome::Draw | Outcome::TeamB));
            let market = self.markets.get(market_id).expect("market not found");
            assert_eq!(market.status, MarketStatus::Open);
            assert!(self.env().block_timestamp() <= market.close_time);

            let value = self.env().transferred_value();
            assert!(value > 0);

            let caller = self.env().caller();
            let current = self.positions.get((market_id, caller, outcome)).unwrap_or(0);
            let updated_position = current.checked_add(value).expect("position overflow");
            self.positions.insert((market_id, caller, outcome), &updated_position);

            let mut pools = self.pools.get(market_id).unwrap_or_default();
            match outcome {
                Outcome::TeamA => pools.team_a = Self::add_balance(pools.team_a, value),
                Outcome::Draw => pools.draw = Self::add_balance(pools.draw, value),
                Outcome::TeamB => pools.team_b = Self::add_balance(pools.team_b, value),
                Outcome::Void => unreachable!(),
            }
            pools.total = Self::add_balance(pools.total, value);
            self.pools.insert(market_id, &pools);
        }

        #[ink(message)]
        pub fn get_market(&self, market_id: u32) -> Option<Market> {
            self.markets.get(market_id)
        }

        #[ink(message)]
        pub fn get_pools(&self, market_id: u32) -> Pools {
            self.pools.get(market_id).unwrap_or_default()
        }

        fn add_balance(left: Balance, right: Balance) -> Balance {
            left.checked_add(right).expect("pool overflow")
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use ink::env::test;

        #[ink::test]
        fn owner_can_create_market() {
            let mut contract = WorldCupTriMarket::new();
            let id = contract.create_market(
                "wc-2026-001-mex-rsa".into(),
                "Mexico".into(),
                "South Africa".into(),
                1_781_203_200,
                1_781_202_900,
            );

            let market = contract.get_market(id).expect("market exists");
            assert_eq!(market.team_a, "Mexico");
            assert_eq!(market.team_b, "South Africa");
            assert_eq!(market.status, MarketStatus::Open);
        }

        #[ink::test]
        fn support_updates_selected_pool_and_total() {
            let accounts = test::default_accounts::<ink::env::DefaultEnvironment>();
            test::set_caller::<ink::env::DefaultEnvironment>(accounts.alice);
            let mut contract = WorldCupTriMarket::new();
            let id = contract.create_market(
                "wc-2026-001-mex-rsa".into(),
                "Mexico".into(),
                "South Africa".into(),
                1_781_203_200,
                1_781_202_900,
            );

            test::set_block_timestamp::<ink::env::DefaultEnvironment>(1_781_202_000);
            test::set_value_transferred::<ink::env::DefaultEnvironment>(10);
            test::set_caller::<ink::env::DefaultEnvironment>(accounts.bob);
            contract.support(id, Outcome::TeamA);

            let pools = contract.get_pools(id);
            assert_eq!(pools.team_a, 10);
            assert_eq!(pools.draw, 0);
            assert_eq!(pools.team_b, 0);
            assert_eq!(pools.total, 10);
        }
    }
}
