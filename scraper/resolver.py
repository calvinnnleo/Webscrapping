from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional
from config_schema import SourcesRootConfig, SourceConfig, Branch


@dataclass(frozen=True)
class ConfigResolver:
    cfg: SourcesRootConfig

    def list_branches(self) -> List[Branch]:
        return self.cfg.branches

    def get_branch(self, branch_id: str) -> Optional[Branch]:
        for b in self.cfg.branches:
            if b.id == branch_id:
                return b
        return None

    def list_sources(self, enabled_only: bool = True) -> List[SourceConfig]:
        if not enabled_only:
            return list(self.cfg.sources)
        return [s for s in self.cfg.sources if s.enabled]

    def get_source(
        self, source_id: str, enabled_only: bool = True
    ) -> Optional[SourceConfig]:
        for s in self.cfg.sources:
            if s.id == source_id and ((not enabled_only) or s.enabled):
                return s
        return None

    def sources_by_branch(
        self, branch_id: str, enabled_only: bool = True
    ) -> List[SourceConfig]:
        out = [s for s in self.cfg.sources if s.branch_id == branch_id]
        if enabled_only:
            out = [s for s in out if s.enabled]
        return out

    def get_branch_keywords(self, branch_id: str) -> List[str]:
        """Get keywords for branch content filtering.

        Returns branch name + configured keywords (all lowercased).
        """
        branch = self.get_branch(branch_id)
        if not branch:
            return []
        # Always include branch name as a keyword
        keywords = [branch.name.lower()]
        # Add configured keywords
        keywords.extend([kw.lower() for kw in branch.keywords])
        return keywords
