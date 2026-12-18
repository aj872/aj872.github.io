export class StructureParseError extends Error {
    constructor(message){
        super(message);
        this.name = 'StructureParseError';
    }
}
