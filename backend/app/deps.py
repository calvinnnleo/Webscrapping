from fastapi import Request
from scraper.resolver import ConfigResolver

def get_config_resolver(request: Request) -> ConfigResolver:
    return request.app.state.config_resolver